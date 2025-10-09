import * as brevo from "@getbrevo/brevo";

if (!process.env.BREVO_API_KEY) {
  console.warn("BREVO_API_KEY is not defined - emails will not be sent");
}

const apiInstance = new brevo.TransactionalEmailsApi();
apiInstance.setApiKey(
  brevo.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY || ""
);

export { apiInstance };