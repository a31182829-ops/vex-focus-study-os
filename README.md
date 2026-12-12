# GFOCUS

A study app for students: focus timer, flashcards, quizzes, planner, progress
tracking and an AI study helper that runs Llama 3.2 inside your own browser.
Your notes and progress stay on your device.

Live site: https://vexstudyos.vercel.app/

## Run it locally

```bash
npm install
npm run dev      # start a local dev server
npm run build    # production build into dist/
```

The app is a single static page (`index.html`) built with Vite and hosted on
Vercel. The community reviews feature uses the serverless function in
`api/reviews.js`, which needs its own Redis (Upstash) database and secrets.

## Privacy

GFOCUS has no accounts and no ads. Read the full policy at
https://vexstudyos.vercel.app/privacy

## License

GFOCUS is proprietary software. Copyright (c) 2026 Aadi. All rights
reserved. See [LICENSE](LICENSE) for the full terms.

- **Source code, design and assets:** you may not copy, modify, distribute,
  sublicense or use them outside this app without written permission.
- **Name, logo and videos:** the GFOCUS name, logo and intro videos in
  `public/resources/` are also protected.
- **Third-party software and models:** WebLLM, pdf.js, the Llama 3.2 model and
  the fonts keep their own licences. See
  [LICENSE-THIRD-PARTY.txt](LICENSE-THIRD-PARTY.txt).

## Support

Bugs, ideas and security reports: 01gfocus@gmail.com. Please report security
problems privately by email rather than in a public issue.


## Project layout
- `main/` contains the main GFOCUS app and Vercel/Vite project files. Deploy this folder as the project root.
- `reviews/index.html` is the standalone community reviews page source. A deployable copy is also included at `main/public/reviews/index.html`, so it is published at `/reviews/` with the main app.
- The loading video is at `main/public/resources/1000029155.mp4`.
