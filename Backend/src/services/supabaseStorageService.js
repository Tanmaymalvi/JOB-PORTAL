import supabase from "../config/supabase.js";

/**
 * Uploads a file (Buffer, ArrayBuffer, Blob, Stream, etc.) to a specified Supabase Storage bucket.
 * 
 * @param {string} bucket - The storage bucket name (e.g. 'profile-images', 'resumes').
 * @param {string} path - The destination path/filename inside the bucket.
 * @param {Buffer|ArrayBuffer|Blob|string|ReadableStream} fileBody - The file content data.
 * @param {Object} [options] - Options configuration containing content-type or cache control info.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} The upload response or error message.
 */
export const uploadFile = async (bucket, path, fileBody, options = {}) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }

    // Ensure bucket exists or create it
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      if (!buckets || !buckets.find(b => b.name === bucket)) {
        console.log(`[Supabase Storage Service] Creating public bucket '${bucket}'`);
        await supabase.storage.createBucket(bucket, {
          public: true,
          allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'],
          fileSizeLimit: 10 * 1024 * 1024
        });
      }
    } catch (bucketErr) {
      console.warn(`[Supabase Storage Warning] Could not verify/create bucket '${bucket}':`, bucketErr.message);
    }

    const defaultOptions = { upsert: true, ...options };
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, fileBody, defaultOptions);
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Storage Service] uploadFile to bucket '${bucket}' at path '${path}' failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Deletes one or more files from a specified storage bucket.
 * 
 * @param {string} bucket - The storage bucket name.
 * @param {string|string[]} paths - Single path string or array of path strings to delete.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} The delete response or error message.
 */
export const deleteFile = async (bucket, paths) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const filePaths = Array.isArray(paths) ? paths : [paths];
    const { data, error } = await supabase.storage
      .from(bucket)
      .remove(filePaths);
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Storage Service] deleteFile from bucket '${bucket}' failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Retrieves the public access URL for a file in a specified bucket.
 * Note: This function executes synchronously and returns the URL string or an error object.
 * 
 * @param {string} bucket - The storage bucket name.
 * @param {string} path - The path/filename of the asset.
 * @returns {{success: boolean, publicUrl?: string, error?: string}} Public URL wrapper object.
 */
export const getPublicUrl = (bucket, path) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    if (!data || !data.publicUrl) {
      throw new Error("Could not retrieve public URL");
    }
    return { success: true, publicUrl: data.publicUrl };
  } catch (error) {
    console.error(`[Supabase Storage Service] getPublicUrl for bucket '${bucket}' at path '${path}' failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};
