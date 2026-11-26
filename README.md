# ShelfPilot for Noon

A seller operations toolkit for Noon UAE. Run a fictional shop from the terminal or Telegram, look up packing labels, and turn a list of SKUs and quantities into a packing list. A separate live command reads current UAE prices through the official Noon Partner API.

## Try the sample shop

Requires Node.js 22 or later. The demo runs offline with Node's built-in libraries.

```sh
npm run demo
node src/cli.mjs price DEMO-MUG
node src/cli.mjs label DEMO-PAD
node src/cli.mjs pack DEMO-MUG=2 DEMO-PAD=3
npm test
```

The packing command combines repeated SKUs and checks the quantity against available units. The output is a local draft. Warehouse shipment submission and delivery-slot booking take place in Seller Lab. The sample label strings are fictional.

## Telegram demo

Create a bot using Telegram's BotFather. Set `TELEGRAM_BOT_TOKEN` and your numeric `TELEGRAM_USER_ID` in the environment, then run:

```sh
node src/telegram.mjs
```

Open the bot in a private chat and send `/catalog`, `/price DEMO-MUG`, or `/pack DEMO-MUG=2`. Only the configured user's private chat is accepted. Telegram uses the sample catalog and requires no Noon credentials or model subscription.

## Read prices for your own shop

Obtain a service-account JSON file for your seller project and store it outside this checkout. Set `NOON_API_KEY_FILE` to its path. Pass your own partner SKUs as individual arguments:

```sh
node src/cli.mjs live-prices "YOUR-FIRST-SKU" "YOUR-SECOND-SKU"
```

The client signs a login request locally, keeps the resulting session cookie in memory, and reads prices in a single batch. The tests generate a temporary key and exercise this flow against a mock transport. [Noon credentials guide](https://noon-docs.noonpartners.dev/docs/authentication/getting-credentials) · [Pricing guide](https://noon-docs.noonpartners.dev/docs/pricing/guides/read-prices)

ShelfPilot is an independent project. This public edition contains the runnable demo and pricing client.
