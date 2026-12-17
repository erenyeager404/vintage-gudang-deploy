const typeDefs = `#graphql
  type TransaksiMasuk {
    id: ID!
    tanggal: String!
    business_partner_id: ID
    user_id: ID
    business_partner: BusinessPartner
    user: User
    details: [DetailMasuk]
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input TransaksiMasukInput {
    tanggal: String!
    business_partner_id: ID
    user_id: ID
  }

  input TransaksiMasukUpdateInput {
    tanggal: String
    business_partner_id: ID
  }

  # Satu baris rincian barang pada form transaksi
  input ItemTransaksiInput {
    barang_id: ID!
    qty: Int!
    resep_pemecahan_id: ID
  }

  # Header + seluruh rincian barang, disimpan sekaligus dalam satu transaksi database
  input TransaksiMasukLengkapInput {
    tanggal: String!
    business_partner_id: ID!
    items: [ItemTransaksiInput!]!
  }

  type Query {
    getTransaksiMasuk: [TransaksiMasuk]
    getTransaksiMasukById(id: ID!): TransaksiMasuk
  }

  type Mutation {
    tambahTransaksiMasuk(input: TransaksiMasukLengkapInput!): TransaksiMasuk
    createTransaksiMasuk(input: TransaksiMasukInput!): TransaksiMasuk
    updateTransaksiMasuk(id: ID!, input: TransaksiMasukUpdateInput!): TransaksiMasuk
    deleteTransaksiMasuk(id: ID!): Boolean
  }
`;

module.exports = typeDefs;