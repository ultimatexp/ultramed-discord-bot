const { supabase } = require('./supabase');

const BUCKET_NAME = 'documents';

/**
 * Uploads a buffer to Supabase Storage
 * @param {Buffer} buffer - Image or file buffer
 * @param {string} fileName - Destination filename
 * @param {string} contentType - Mime type
 * @returns {Promise<string>} Public URL of the uploaded file
 */
async function uploadDocument(buffer, fileName, contentType) {
  try {
    // Ensure bucket exists (best effort, create if fails or check skip)
    // In production service role key can create/list buckets
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets.find(b => b.id === BUCKET_NAME)) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 5242880, // 5MB
      });
    }

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, buffer, {
        contentType,
        upsert: true
      });

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  } catch (error) {
    console.error('Storage upload error:', error.message);
    throw error;
  }
}

module.exports = { uploadDocument };
