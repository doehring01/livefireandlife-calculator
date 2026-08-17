// netlify/functions/subscribe.js
//
// Adds a subscriber to MailerLite and assigns them to the
// "Newsletter Subscribers" group so the welcome automation fires.
//
// Requires an environment variable set in Netlify:
//   MAILERLITE_API_KEY = <MailerLite API key>

const MAILERLITE_GROUP_ID = "195527783424722420"; // "Newsletter Subscribers"

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  let email;
  try {
    const params = new URLSearchParams(event.body);
    email = (params.get("EMAIL") || params.get("email") || "").trim().toLowerCase();
  } catch (err) {
    return { statusCode: 400, body: JSON.stringify({ error: "Malformed request" }) };
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Please enter a valid email address." }) };
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    console.error("Missing MAILERLITE_API_KEY environment variable");
    return { statusCode: 500, body: JSON.stringify({ error: "Server misconfiguration." }) };
  }

  try {
    const response = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        email: email,
        groups: [MAILERLITE_GROUP_ID],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("MailerLite API error:", response.status, errBody);
      return {
        statusCode: 502,
        body: JSON.stringify({ error: "Something went wrong subscribing you. Please try again." }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, message: "You're subscribed!" }),
    };
  } catch (err) {
    console.error("Subscribe function error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Something went wrong. Please try again." }),
    };
  }
};
