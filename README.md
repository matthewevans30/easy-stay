# EasyStay

A text-message concierge for short-term rentals. A guest texts a number and gets answers about the place they're staying in: the door code, the wifi, how the hot tub works, where to eat nearby. The host sets up each property once and doesn't have to answer the same questions at 11pm.

I built it between August 2024 and March 2025 as a product demo. It never had paying customers.

![A guest's conversation with the assistant, and the host's dashboard](docs/screens.jpg)

This repo is the API: everything between the guest's phone and the assistant. The host dashboard (a Next.js app) isn't included, because it was built on third-party UI templates that I can't republish.

## How it works

1. **A host adds a property** and uploads its guide: check-in steps, house rules, local tips. The guide is stored with OpenAI so an assistant can search it.
2. **The host registers a stay** with the guest's name, number and dates. That creates an assistant briefed on the property and the guest, a thread to hold the conversation, and a welcome message scheduled for shortly before check-in.
3. **The guest opts in.** US carriers require consent before a business texts someone, so each number goes through a small state machine (waiting, consented, revoked) before any message is sent to it.
4. **The guest texts a question.** The webhook finds their stay by phone number, passes the question to their assistant, and texts the answer back.
5. **The host can read every conversation** in the dashboard, with delivery status.

```
guest's phone ── Twilio (SMS) ──┐
              ── Sendblue (iMessage) ──┤
                                ▼
                        Express API ── OpenAI Assistants (one per stay, file search over the guide)
                          │     │
                    Postgres   Redis + Bull (scheduled welcome messages)
                          ▲
            host dashboard (not in this repo) ── Stripe (plans)
```

## Where to look

| File | What it does |
|---|---|
| `services/consent.js` | The opt-in state machine that every incoming text goes through first. |
| `services/guestMessages.js` | Decides what to text back: a consent prompt, the welcome, or the assistant's answer. |
| `services/assistant.js` | Creating an assistant per stay and asking it a question. |
| `routes/stays.js` | Registering a stay: assistant, thread and scheduled welcome in one request. |
| `lib/queue.js` | The scheduled messages, and the consent check before each one is sent. |
| `routes/billing.js`, `routes/stripeWebhook.js` | Stripe checkout and upgrading a host once the payment goes through. |
| `middleware/auth.js` | How the API knows which host a request is from. |
| `prisma/schema.prisma` | The data model. |

## Run it locally

You need Node 20 or later, PostgreSQL and Redis. Texting and billing need accounts with Twilio, Sendblue, OpenAI and Stripe, but the tests need none of them.

```bash
npm install
cp .env.example .env        # fill in what you have
npx prisma migrate deploy
npm test
npm start
```

## Stack

Node, Express, Prisma, PostgreSQL, Redis with Bull, the OpenAI Assistants API, Twilio, Sendblue, Stripe and SendGrid.

## Status

A finished demo, not a maintained product. Two things to know before running it:

- It uses OpenAI's Assistants API, which OpenAI has been retiring in favour of the Responses API. Check that it is still available; `services/assistant.js` is the only file that talks to it.
- The dashboard that calls this API is private, so the routes under `/api` are documented by the code and the tests, not by a client you can click through.

## About the history

The commits are a tidied retelling of the original private repo, which had a few hundred work-in-progress commits. The code was rewritten for clarity and its bugs fixed along the way, and each commit is dated to when that part was first built.

The last two commits are from when I cleaned the project up to publish it. They hold the security changes I'd insist on now: requests are tied to a signed-in host by a token instead of an id sent by the browser, and the Twilio and Sendblue webhooks are verified.

## Licence

MIT. See [LICENSE](LICENSE).
