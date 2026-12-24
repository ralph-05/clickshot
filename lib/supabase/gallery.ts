import { createClient } from './client'

export type SavedStrip = {
  id: string
  caption: string
  image: string
  createdAt: string
  synced?: boolean
}

type PhotoStripRow = {
  id: string
  caption_text: string
  image_url: string | null
  created_at: string
}

const bucketName = 'photo-booth-strips'

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

async function imageDataToBlob(image: string) {
  const response = await fetch(image)
  if (!response.ok) throw new Error('Could not read the saved photo strip.')
  return response.blob()
}

function blobToImageData(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not load a saved photo strip.'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Could not load a saved photo strip.'))
    reader.readAsDataURL(blob)
  })
}

async function uploadStrip(userId: string, strip: SavedStrip) {
  const supabase = createClient()
  const path = `${userId}/${strip.id}.jpg`
  const blob = await imageDataToBlob(strip.image)
  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  throwOnError(uploadError)

  const { error: rowError } = await supabase.from('photo_strips').upsert({
    id: strip.id,
    user_id: userId,
    share_slug: strip.id.replaceAll('-', ''),
    template_id: 'Classic 35mm Filmstrip',
    filter_name: 'Normal',
    caption_text: strip.caption,
    image_url: path,
    is_public: false,
    created_at: strip.createdAt,
  }, { onConflict: 'id' })
  throwOnError(rowError)
}

async function loadStrip(row: PhotoStripRow): Promise<SavedStrip> {
  if (!row.image_url) throw new Error(`Saved strip ${row.id} has no image path.`)

  const supabase = createClient()
  const { data, error } = await supabase.storage
    .from(bucketName)
    .download(row.image_url)
  throwOnError(error)
  if (!data) throw new Error(`Could not download saved strip ${row.id}.`)

  return {
    id: row.id,
    caption: row.caption_text,
    image: await blobToImageData(data),
    createdAt: row.created_at,
    synced: true,
  }
}

export async function syncGallery(userId: string, guestStrips: SavedStrip[]) {
  const supabase = createClient()
  const { data: existingRows, error: existingError } = await supabase
    .from('photo_strips')
    .select('id')
    .eq('user_id', userId)
  throwOnError(existingError)

  const existingIds = new Set((existingRows ?? []).map(row => row.id))
  for (const strip of guestStrips) {
    if (!existingIds.has(strip.id)) await uploadStrip(userId, strip)
  }

  const { data: rows, error: rowsError } = await supabase
    .from('photo_strips')
    .select('id, caption_text, image_url, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  throwOnError(rowsError)

  return Promise.all((rows ?? []).map(row => loadStrip(row)))
}

export async function saveSyncedStrip(userId: string, strip: SavedStrip) {
  await uploadStrip(userId, strip)
  return { ...strip, synced: true }
}

export async function deleteSyncedStrip(userId: string, stripId: string) {
  const supabase = createClient()
  const { data: row, error: readError } = await supabase
    .from('photo_strips')
    .select('image_url')
    .eq('id', stripId)
    .eq('user_id', userId)
    .maybeSingle()
  throwOnError(readError)
  if (!row) return null

  const { error: deleteError } = await supabase
    .from('photo_strips')
    .delete()
    .eq('id', stripId)
    .eq('user_id', userId)
  throwOnError(deleteError)

  if (!row.image_url) return null
  const { error: storageError } = await supabase.storage
    .from(bucketName)
    .remove([row.image_url])
  return storageError ? storageError.message : null
}
