import Stripe from "npm:stripe";
import { Hono } from "npm:hono";

export function registerCheckoutRoutes(app: Hono) {
    app.post("/make-server-772bad1f/create-checkout-session", async (c) => {
        const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
        if (!stripeKey) {
            console.error("STRIPE_SECRET_KEY is missing");
            return c.json({ error: "Stripe configuration missing" }, 500);
        }

        try {
            // Initialize Stripe
            // @ts-ignore: Deno/npm compat
            const stripe = new Stripe(stripeKey, {
                apiVersion: '2025-01-27.acacia', // Latest stable or pinned
                httpClient: Stripe.createFetchHttpClient(),
            });

            const body = await c.req.json();
            const { successUrl, cancelUrl, customerEmail } = body;

            // Create Checkout Session
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items: [
                    {
                        price_data: {
                            currency: 'usd',
                            product_data: {
                                name: 'Growth Student Pro',
                                description: 'Unlock unlimited courses, long-term memory engine, and advanced wellbeing tools.',
                                // images: [], 
                            },
                            unit_amount: 999, // $9.99
                            recurring: {
                                interval: 'month',
                            },
                        },
                        quantity: 1,
                    },
                ],
                mode: 'subscription',
                success_url: successUrl || 'https://growthstudent.com/success',
                cancel_url: cancelUrl || 'https://growthstudent.com/cancel',
                customer_email: customerEmail,
                // metadata: {
                //     userId: ...
                // }
            });

            return c.json({ sessionId: session.id, url: session.url });
        } catch (error: any) {
            console.error("Stripe Checkout Error:", error);
            return c.json({ error: error.message }, 500);
        }
    });
}
