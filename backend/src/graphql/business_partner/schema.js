const typeDefs = `#graphql
  type BusinessPartner {
    id: ID!
    nama_partner: String!
    kontak: String
    alamat: String
    created_at: String
    updated_at: String
    deleted_at: String
  }

  input BusinessPartnerInput {
    nama_partner: String!
    kontak: String
    alamat: String
  }

  input BusinessPartnerUpdateInput {
    nama_partner: String
    kontak: String
    alamat: String
  }

  type Query {
    getBusinessPartner: [BusinessPartner]
    getBusinessPartnerById(id: ID!): BusinessPartner
  }

  type Mutation {
    createBusinessPartner(input: BusinessPartnerInput!): BusinessPartner
    updateBusinessPartner(id: ID!, input: BusinessPartnerUpdateInput!): BusinessPartner
    deleteBusinessPartner(id: ID!): Boolean
  }
`;

module.exports = typeDefs;
