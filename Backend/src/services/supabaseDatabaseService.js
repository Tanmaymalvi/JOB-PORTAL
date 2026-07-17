import supabase from "../config/supabase.js";

/**
 * Fetch records from a specified table.
 * 
 * @param {string} table - The PostgreSQL table name.
 * @param {string} query - The select query string (default is '*').
 * @param {Object} match - An object containing exact match key-value criteria.
 * @returns {Promise<{success: boolean, data?: any[], error?: string}>} Responding data array or error message.
 */
export const selectData = async (table, query = "*", match = {}) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    let builder = supabase.from(table).select(query);
    if (match && Object.keys(match).length > 0) {
      builder = builder.match(match);
    }
    const { data, error } = await builder;
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Database Service] selectData from ${table} failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Fetch a single record by its ID.
 * 
 * @param {string} table - The PostgreSQL table name.
 * @param {string} id - The record's UUID.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Responding data row or error message.
 */
export const findById = async (table, id) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Database Service] findById from ${table} for ID ${id} failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Insert a new record (or records) into a specified table.
 * 
 * @param {string} table - The PostgreSQL table name.
 * @param {Object|Object[]} data - The data payload object or array of objects to insert.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Responding inserted records or error message.
 */
export const insertData = async (table, data) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data: insertedData, error } = await supabase
      .from(table)
      .insert(data)
      .select();
    if (error) throw error;
    return { success: true, data: insertedData };
  } catch (error) {
    console.error(`[Supabase Database Service] insertData into ${table} failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Update existing record(s) matching the criteria.
 * 
 * @param {string} table - The PostgreSQL table name.
 * @param {Object} match - The matching criteria object.
 * @param {Object} data - The updating properties payload object.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Responding updated records or error message.
 */
export const updateData = async (table, match, data) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    if (!match || Object.keys(match).length === 0) {
      throw new Error("Match criteria is required for updates to prevent accidental global overrides");
    }
    const { data: updatedData, error } = await supabase
      .from(table)
      .update(data)
      .match(match)
      .select();
    if (error) throw error;
    return { success: true, data: updatedData };
  } catch (error) {
    console.error(`[Supabase Database Service] updateData in ${table} failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Delete record(s) matching the criteria.
 * 
 * @param {string} table - The PostgreSQL table name.
 * @param {Object} match - The matching criteria object to select which rows to delete.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Responding deleted records metadata or error message.
 */
export const deleteData = async (table, match) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    if (!match || Object.keys(match).length === 0) {
      throw new Error("Match criteria is required for deletes to prevent accidental global deletes");
    }
    const { data: deletedData, error } = await supabase
      .from(table)
      .delete()
      .match(match)
      .select();
    if (error) throw error;
    return { success: true, data: deletedData };
  } catch (error) {
    console.error(`[Supabase Database Service] deleteData from ${table} failed:`, error);
    return { success: false, error: error.message || String(error) };
  }
};
