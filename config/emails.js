const emailStyle = `<style>
    body {
      font-family: Arial, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #1e1e1e; /* Dark gray background */
      color: #ffffff; /* White text */
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
      border-radius: 10px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
      overflow: hidden;
    }
    .header {
      text-align: center;
      background: linear-gradient(145deg, #3ABAB4, #667EEA, #1e1e1e);
      padding: 20px 0;
      border-radius: 10px 10px 0 0;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      color: #ffffff;
    }
    .content {
      background-color: #2a2a2a; /* Slightly lighter dark gray */
      padding: 20px;
      border-radius: 0 0 10px 10px;
      text-align: left;
      line-height: 1.6;
    }
    .content p, .content li {
      font-size: 16px;
      color: #dcdcdc; /* Light gray for readability */
    }
    .content ul {
      padding-left: 20px;
    }
    .footer {
      text-align: center;
      font-size: 14px;
      margin-top: 20px;
      color: #aaaaaa; /* Dimmed text for footer */
    }
    .footer a {
      color: #3ABAB4;
      text-decoration: underline;
    }
    .button {
      display: inline-block;
      background: linear-gradient(145deg, #667EEA, #3ABAB4);
      color: #ffffff;
      text-decoration: none;
      padding: 10px 20px;
      border-radius: 5px;
      font-size: 16px;
      margin: 20px 0;
      text-align: center;
    }
    .button:hover {
      background: linear-gradient(145deg, #3ABAB4, #667EEA);
    }
  </style>`;

// Sent to someone who signs up for news on the marketing site.
const welcome = {
  subject: "Welcome to EasyStayAI",
  html: `<!DOCTYPE html>
<html>
<head>
  ${emailStyle}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to EasyStayAI!</h1>
    </div>
    <div class="content">
      <p>Hi there,</p>
      <p>Thank you for signing up to learn more about EasyStayAI!</p>
      <p>We’re here to make life easier for property hosts and better for their guests. EasyStayAI simplifies guest communication by using AI-powered assistants to:</p>
      <ul>
        <li>Answer guest questions instantly.</li>
        <li>Provide personalized recommendations for local activities.</li>
        <li>Deliver check-in and check-out details—all via text or iMessage.</li>
      </ul>
      <p>No apps, no delays—just smooth, stress-free hosting and happy guests.</p>
      <p>Stay tuned for updates, and feel free to reply to this email if you have any questions.</p>
      <a href="https://www.easystayai.com" class="button">Learn More</a>
      <p>We’re excited to have you with us!</p>
      <p>Thanks,<br>The EasyStayAI Team</p>
    </div>
    <div class="footer">
      <p>You received this email because you signed up on our website. If you didn't, please <a href="{{unsubscribeLink}}">unsubscribe</a>.</p>
    </div>
  </div>
</body>
</html>
`,
};

// Sent to someone who asks for early access.
const earlyAccess = {
  subject: "EasyStayAI Early Access",
  html: `<!DOCTYPE html>
<html>
<head>
  ${emailStyle}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Early Access!</h1>
    </div>
    <div class="content">
      <p>Hi there,</p>
      <p>You have been added to the list for early access!</p>
      <p>Unfortunately, we are currently full, but keep an eye out for a follow up email for our next Beta release. We appreciate your enthusiasm and are working to get this tech available
      to you as soon as possible.</p>
      <p>Stay tuned for updates, and feel free to reply to this email if you have any questions.</p>
      <a href="https://www.easystayai.com" class="button">Learn More</a>
      <p>We're excited to share this tool with you!</p>
      <p>Thanks,<br>The EasyStayAI Team</p>
    </div>
    <div class="footer">
      <p>You received this email because you signed up on our website. If you didn't, please <a href="{{unsubscribeLink}}">unsubscribe</a>.</p>
    </div>
  </div>
</body>
</html>
`,
};

module.exports = { welcome, earlyAccess };
