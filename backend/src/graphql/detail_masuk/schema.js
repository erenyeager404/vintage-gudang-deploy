const typeDefs = `#graphql
  type DetailMasuk {
    id: ID!
    transaksi_id: ID!
    barang_id: ID!
    qty: Int!
    barang: Barang
    transaksi: TransaksiMasuk
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input DetailMasukInput {
    transaksi_id: ID!
    barang_id: ID!
    qty: Int!
  }

  input DetailMasukUpdateInput {
    transaksi_id: ID
    barang_id: ID
    qty: Int
  }

  type Query {
    getDetailMasuk: [DetailMasuk]
    getDetailMasukById(id: ID!): DetailMasuk
    getDetailMasukByTransaksiId(transaksi_id: ID!): [DetailMasuk]
  }

  type Mutation {
    createDetailMasuk(input: DetailMasukInput!): DetailMasuk
    updateDetailMasuk(id: ID!, input: DetailMasukUpdateInput!): DetailMasuk
    deleteDetailMasuk(id: ID!): Boolean
  }
`;

module.exports = typeDefs;
