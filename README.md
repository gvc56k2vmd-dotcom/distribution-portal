# Distribution Portal

Mock IMS Ventures agent network portal. Use it to review the distribution design on your machine.

## View on your local machine

1. Clone this branch (or download the files).
2. In a terminal, go to the project folder.
3. Start a local server:

```bash
python3 -m http.server 5173
```

If you prefer npm:

```bash
npm start
```

4. Open [http://localhost:5173](http://localhost:5173) in your browser.
5. On the sign-in screen, click **Open portal**. Any password works; this is a front-end preview with sample data.

To skip sign-in and jump straight into the portal, open [http://localhost:5173/?preview=1](http://localhost:5173/?preview=1). Add `&view=agents`, `&view=products`, `&view=float`, `&view=sales`, or `&view=targets` to land on a specific screen.

You can then move through Overview, Agents, Products, Float, Sales ledger, and Targets.

## What this mock covers

- Agent recruitment, onboarding status, and MTD performance
- Airtime, data, ACS, nano credit, and related products
- Master float and low-balance top-ups
- Regional targets for the Trade Development scorecard
