const typeDefs = `#graphql
  type ResepPemecahan {
    id: ID!
    barang_asal_id: ID!
    barang_hasil_id: ID!
    qty_hasil: Float!
    barang_asal: Barang
    barang_hasil: Barang
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input ResepPemecahanInput {
    barang_asal_id: ID!
    barang_hasil_id: ID!
    qty_hasil: Float!
  }

  input ResepPemecahanUpdateInput {
    barang_asal_id: ID
    barang_hasil_id: ID
    qty_hasil: Float
  }

  # Input form Eksekusi Pemecahan Barang
  input EksekusiPemecahanInput {
    resep_pemecahan_id: ID!
    jumlah: Int!          # jumlah barang asal yang dipecah
    tanggal: String       # opsional, default hari ini
  }

  # Satu baris riwayat pemecahan barang
  type RiwayatPemecahan {
    id: ID!
    transaksi_id: ID!
    no_referensi: String!
    tanggal: String!
    created_at: String
    resep_pemecahan_id: ID
    barang_asal: Barang
    barang_hasil: Barang
    jumlah_asal: Int!
    qty_hasil: Float!
    jumlah_hasil: Int!
    petugas: User
  }

  type Query {
    getRiwayatPemecahan: [RiwayatPemecahan]
    getResepPemecahan: [ResepPemecahan]
    getResepPemecahanById(id: ID!): ResepPemecahan
    getResepPemecahanByBarangAsal(barang_asal_id: ID!): [ResepPemecahan]
  }

  type Mutation {
    eksekusiPemecahan(input: EksekusiPemecahanInput!): RiwayatPemecahan
    createResepPemecahan(input: ResepPemecahanInput!): ResepPemecahan
    updateResepPemecahan(id: ID!, input: ResepPemecahanUpdateInput!): ResepPemecahan
    deleteResepPemecahan(id: ID!): Boolean
  }
`;

module.exports = typeDefs;
