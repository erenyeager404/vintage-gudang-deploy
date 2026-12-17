const activityLogSchema = `#graphql
  type ActivityLog {
    id: ID!
    user_id: String
    username: String!
    role: String!
    modul: String!
    aksi: String!
    target: String
    detail: String
    created_at: String
  }

  extend type Query {
    getActivityLogs(modul: String, limit: Int): [ActivityLog]
  }
`;

module.exports = activityLogSchema;
