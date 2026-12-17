const typeDefs = `#graphql
  type TransaksiKeluar {
    id: ID!
    no_kuitansi: String!
    tanggal: String!
    user_id: ID
    user: User
    details: [DetailKeluar]
    created_at: String
    updated_at: String
    deleted_at: String
  }

  # no_kuitansi tidak ada di input: selalu dibuat otomatis oleh backend (read-only)
  input TransaksiKeluarInput {
    tanggal: String!
    user_id: ID
  }

  input TransaksiKeluarUpdateInput {
    tanggal: String
  }

  # Header + seluruh rincian barang keluar, disimpan sekaligus dalam satu transaksi database
  input TransaksiKeluarLengkapInput {
    tanggal: String!
    items: [ItemTransaksiInput!]!
  }

  type Query {
    getTransaksiKeluar: [TransaksiKeluar]
    getTransaksiKeluarById(id: ID!): TransaksiKeluar
    getTransaksiKeluarByNoKuitansi(no_kuitansi: String!): TransaksiKeluar
    # Perkiraan nomor kuitansi berikutnya untuk ditampilkan di form (nomor final dibuat saat simpan)
    previewNoKuitansi(tanggal: String!): String!
  }

  type Mutation {
    tambahTransaksiKeluar(input: TransaksiKeluarLengkapInput!): TransaksiKeluar
    createTransaksiKeluar(input: TransaksiKeluarInput!): TransaksiKeluar
    updateTransaksiKeluar(id: ID!, input: TransaksiKeluarUpdateInput!): TransaksiKeluar
    deleteTransaksiKeluar(id: ID!): Boolean
  }
`;

module.exports = typeDefs;