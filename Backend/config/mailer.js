'use strict';

require('dotenv').config();

const Mailjet = require('node-mailjet');
let mailjetClient;

function getClient() {
  const { MJ_APIKEY_PUBLIC, MJ_APIKEY_PRIVATE } = process.env;
  const missing = [
    ['MJ_APIKEY_PUBLIC', MJ_APIKEY_PUBLIC],
    ['MJ_APIKEY_PRIVATE', MJ_APIKEY_PRIVATE],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length) {
    throw new Error(`Configuration Mailjet manquante : ${missing.join(', ')}`);
  }

  if (!mailjetClient) {
    mailjetClient = Mailjet.apiConnect(MJ_APIKEY_PUBLIC, MJ_APIKEY_PRIVATE, {
      options: { timeout: 15000 },
    });
  }
  return mailjetClient;
}

async function sendEmail({ to, subject, html, text, name }) {
  if (typeof to !== 'string' || !to.trim()) throw new TypeError('Une adresse destinataire est requise.');
  if (typeof subject !== 'string' || !subject.trim()) throw new TypeError('Un sujet est requis.');
  if (!html && !text) throw new TypeError('Un contenu HTML ou texte est requis.');

  const fromEmail = process.env.EMAIL_FROM;
  if (!fromEmail) throw new Error('Configuration Mailjet manquante : EMAIL_FROM');

  const message = {
    From: {
      Email: fromEmail,
      Name: process.env.EMAIL_FROM_NAME || 'Tunisia Charity',
    },
    To: [{ Email: to.trim(), ...(name ? { Name: name } : {}) }],
    Subject: subject,
    ...(html ? { HTMLPart: html } : {}),
    ...(text ? { TextPart: text } : {}),
  };

  const result = await getClient()
    .post('send', { version: 'v3.1' })
    .request({ Messages: [message] });

  const responseMessage = result.body?.Messages?.[0];
  if (responseMessage?.Status !== 'success') {
    const detail = responseMessage?.Errors?.map((item) => item.ErrorMessage).join('; ');
    throw new Error(detail || 'Mailjet n’a pas accepté le message.');
  }

  return {
    messageId: responseMessage.To?.[0]?.MessageID,
    response: result.body,
  };
}

module.exports = { sendEmail };
