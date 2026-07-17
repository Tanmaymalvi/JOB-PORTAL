import supabase from "../lib/supabase";

/**
 * Uploads a file to a specified storage bucket.
 * 
 * @param {string} bucket - The storage bucket name (e.g. 'profile-images', 'resumes').
 * @param {string} path - The destination path/filename within the bucket.
 * @param {File} file - The file object to upload.
 * @param {Object} [options] - Extra options such as upsert.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} The upload response or error message.
 */
export const uploadFile = async (bucket, path, file, options = { upsert: true }) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, options);
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Storage] uploadFile to bucket '${bucket}' at path '${path}' failed:`, error);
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
    console.error(`[Supabase Storage] deleteFile from bucket '${bucket}' failed:`, error);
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
    console.error(`[Supabase Storage] getPublicUrl for bucket '${bucket}' at path '${path}' failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};
