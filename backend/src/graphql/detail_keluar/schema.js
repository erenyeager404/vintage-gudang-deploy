const typeDefs = `#graphql
  type DetailKeluar {
    id: ID!
    transaksi_id: ID!
    barang_id: ID!
    resep_pemecahan_id: ID
    qty: Int!
    barang: Barang
    transaksi: TransaksiKeluar
    resep_pemecahan: ResepPemecahan
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input DetailKeluarInput {
    transaksi_id: ID!
    barang_id: ID!
    resep_pemecahan_id: ID
    qty: Int!
  }

  input DetailKeluarUpdateInput {
    transaksi_id: ID
    barang_id: ID
    resep_pemecahan_id: ID
    qty: Int
  }

  type Query {
    getDetailKeluar: [DetailKeluar]
    getDetailKeluarById(id: ID!): DetailKeluar
    getDetailKeluarByTransaksiId(transaksi_id: ID!): [DetailKeluar]
  }

  type Mutation {
    createDetailKeluar(input: DetailKeluarInput!): DetailKeluar
    updateDetailKeluar(id: ID!, input: DetailKeluarUpdateInput!): DetailKeluar
    deleteDetailKeluar(id: ID!): Boolean
  }
`;

module.exports = typeDefs;
