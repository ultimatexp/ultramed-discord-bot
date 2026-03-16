const { supabase } = require('./supabase');

function generateId() {
  return crypto.randomUUID();
}

async function createInventoryItem(data) {
  const id = generateId();
  const record = {
    id,
    name: data.name || '',
    category: data.category || '',
    sellingPrice: data.sellingPrice || 0,
    type: data.type || 'Supply',
    stock: data.stock ?? null,
    costPrice: data.costPrice ?? null,
    sku: data.sku || null,
    description: data.description || null,
    genericName: data.genericName || null,
    brandName: data.brandName || null,
    supplier: data.supplier || null,
    batchNumber: data.batchNumber || null,
    expiryDate: data.expiryDate || null,
    reorderLevel: data.reorderLevel ?? null,
    maxStock: data.maxStock ?? null,
    status: data.status || 'Active',
    isTaxable: data.isTaxable ?? true,
    priceType: data.priceType || 'exclusive',
  };

  const { data: result, error } = await supabase
    .from('inventory')
    .insert(record)
    .select()
    .single();

  if (error) throw new Error(`Create inventory item failed: ${error.message}`);
  return result;
}

async function readInventory(filters = {}, options = {}) {
  let query = supabase.from('inventory').select('*');

  if (filters.id) {
    query = query.eq('id', filters.id);
  }
  if (filters.search || filters.name) {
    const searchTerm = filters.search || filters.name;
    query = query.ilike('name', `%${searchTerm}%`);
  }
  if (filters.category) {
    query = query.ilike('category', `%${filters.category}%`);
  }
  if (filters.type) {
    query = query.eq('type', filters.type);
  }
  if (filters.sku) {
    query = query.eq('sku', filters.sku);
  }
  if (filters.lowStock || filters['low-stock']) {
    // Items where stock is at or below reorder level
    query = query.not('stock', 'is', null)
      .not('reorderLevel', 'is', null)
      .lte('stock', 'reorderLevel');
    
    // Since Supabase doesn't support column-to-column comparison in .lte(),
    // we'll fetch all and filter client-side
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .not('stock', 'is', null)
      .not('reorderLevel', 'is', null);

    if (error) throw new Error(`Read inventory failed: ${error.message}`);
    return data.filter(item => item.stock <= item.reorderLevel);
  }

  const limit = options.limit || 10;
  query = query.limit(limit);

  if (options.orderBy) {
    query = query.order(options.orderBy, { ascending: options.ascending ?? true });
  } else {
    query = query.order('name', { ascending: true });
  }

  const { data, error } = await query;
  if (error) throw new Error(`Read inventory failed: ${error.message}`);
  return data;
}

async function updateInventory(filters, data) {
  let query = supabase.from('inventory').update(data);

  if (filters.id) {
    query = query.eq('id', filters.id);
  } else if (filters.name) {
    // Allow update by exact name match
    query = query.ilike('name', filters.name);
  } else {
    throw new Error('Inventory ID or name is required for update');
  }

  const { data: result, error } = await query.select();

  if (error) throw new Error(`Update inventory failed: ${error.message}`);
  if (!result || result.length === 0) throw new Error('No inventory item found matching the criteria');
  return result[0];
}

module.exports = { createInventoryItem, readInventory, updateInventory };
