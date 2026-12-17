const typeDefs = `#graphql
  enum Role {
    Admin
    Owner
  }

  type User {
    id: ID!
    username: String!
    email: String
    role: Role!
    permissions: [String]
    created_at: String
    updated_at: String
    deleted_at: String
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type OtpResponse {
    ok: Boolean!
    message: String!
  }

  input UserInput {
    username: String!
    email: String
    password: String!
    role: Role!
    permissions: [String]
  }

  input UserUpdateInput {
    username: String
    email: String
    password: String
    role: Role
    permissions: [String]
  }

  type Query {
    getUsers: [User]
    getUserById(id: ID!): User
    getUserByUsername(username: String!): User
    me: User!
  }

  type Mutation {
    login(username: String!, password: String!): AuthPayload!
    requestPasswordReset(email: String!): OtpResponse!
    resetPasswordWithOtp(email: String!, otp: String!, newPassword: String!): Boolean!
    createUser(input: UserInput!): User
    updateUser(id: ID!, input: UserUpdateInput!): User
    deleteUser(id: ID!): Boolean
  }
`;

module.exports = typeDefs;