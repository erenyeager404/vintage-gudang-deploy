const typeDefs = `#graphql
  type Barang {
    id: ID!
    kode_barang: String!
    nama_barang: String!
    kategori: String
    satuan: String
    stok_saat_ini: Int
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input BarangInput {
    kode_barang: String!
    nama_barang: String!
    kategori: String
    satuan: String
    stok_saat_ini: Int
  }

  input BarangUpdateInput {
    kode_barang: String
    nama_barang: String
    kategori: String
    satuan: String
    stok_saat_ini: Int
  }

  type Query {
    getBarang: [Barang]
    getBarangById(id: ID!): Barang
    getBarangByKodeBarang(kode_barang: String!): Barang
  }

  type Mutation {
    createBarang(input: BarangInput!): Barang
    updateBarang(id: ID!, input: BarangUpdateInput!): Barang
    deleteBarang(id: ID!): Boolean
  }
`;

module.exports = typeDefs;
