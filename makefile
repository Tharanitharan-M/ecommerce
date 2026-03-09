.PHONY: dev webhook start test test-unit test-integration test-e2e test-coverage test-watch

# Run Next.js dev server
dev:
	npm run dev

# Run Stripe webhook listener (forwards events to local API)
# Requires: Stripe CLI installed (brew install stripe/stripe-cli/stripe)
# Uses the webhook secret printed by this command in your .env as STRIPE_WEBHOOK_SECRET
webhook:
	stripe listen --forward-to localhost:3000/api/webhooks/stripe

# macOS: Open both in separate Terminal windows with one command
start:
	@osascript -e 'tell application "Terminal" to do script "cd $(shell pwd) && npm run dev"'
	@osascript -e 'tell application "Terminal" to do script "cd $(shell pwd) && stripe listen --forward-to localhost:3000/api/webhooks/stripe"'
	@echo "Opened two Terminal windows: dev server + Stripe webhook"

# Run all unit tests
test:
	npm run test

# Run unit tests only
test-unit:
	npm run test:unit

# Run integration tests only
test-integration:
	npm run test:integration

# Install Playwright browsers (run once before first E2E test)
test-e2e-install:
	npx playwright install chromium

# Run E2E tests (requires dev server, starts automatically)
test-e2e:
	npm run test:e2e

# Run tests with coverage report
test-coverage:
	npm run test:coverage

# Run tests in watch mode (for TDD)
test-watch:
	npm run test:watch