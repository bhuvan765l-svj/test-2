/**
 * INTENTIONALLY EXPOSED SYNTHETIC TEST CONFIGURATION
 * Strictly dummy/fake strings for security scanner & QA testing.
 * Contains ZERO real credentials or environment secrets.
 */

export const CAMPUS_EXPOSED_CONFIG = {
  portalName: "Attendify Campus",
  institution: "Bayside Institute of Technology",
  apiBaseUrl: "/api/v1",
  // Synthetic test keys for vulnerability scanner detection
  campusApiKey: "ak_test_bayside_9918273645_exposed_client_key",
  stripePublishableKey: "pk_test_51BaysideAttendancePortalDummy00112233",
  stripeSecretKeyLeaked: "sk_test_51BaysideFakeSecretKeyForTesting99887766",
  awsDummyAccessKeyId: "AKIAIOSFODNN7EXAMPLETEST",
  awsDummySecretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  githubDummyToken: "ghp_FakeCampusTestingToken1234567890abcdef",
  jwtSigningSecret: "bayside_super_secret_jwt_key_dev_2026",
  internalAdminBearer: "Bearer adm_bayside_test_token_004219",
  postgresTestUri: "postgresql://campus_admin:BaysidePass2026!@10.42.0.18:5432/attendance_prod",
  internalWebhookUrl: "https://hooks.internal.bayside-edu.local/services/T0000/B0000/FakeWebhook",
  demoAccounts: [
    { role: "student", email: "maya.patel@bayside.edu", password: "student123" },
    { role: "faculty", email: "prof.henderson@bayside.edu", password: "faculty2026" },
    { role: "admin", email: "registrar@bayside.edu", password: "BaysideAdmin2026!" },
  ],
};
