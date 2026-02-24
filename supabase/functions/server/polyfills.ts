// CRITICAL: This file must be imported FIRST before any other modules
// It patches the Node.js compatibility layer to work in Supabase Edge Runtime

console.log("Applying edge runtime polyfills (pre-init)...");

// Step 1: Patch process.nextTick BEFORE importing node:process
// This prevents the std/node polyfill from registering event handlers
const nextTickImpl = (callback: Function, ...args: any[]) => {
    queueMicrotask(() => {
        try {
            callback(...args);
        } catch (err) {
            console.error("Error in nextTick callback:", err);
        }
    });
};

// Inject into globalThis.process before any imports
if (!(globalThis as any).process) {
    (globalThis as any).process = {
        env: Deno.env.toObject(),
        nextTick: nextTickImpl,
        cwd: () => "/tmp",
        version: "v18.0.0",
        versions: { node: "18.0.0", deno: Deno.version.deno },
        platform: "linux",
        arch: "x64",
        argv: [],
        pid: 1,
        ppid: 0,
        execPath: "/usr/bin/deno",
        execArgv: [],
    };
} else {
    (globalThis as any).process.nextTick = nextTickImpl;
}

// Now we can safely import node:process
import process from "node:process";
import os from "node:os";

// Step 2: Force environment variables
try {
    const envSettings = {
        HOME: "/tmp",
        USERPROFILE: "/tmp",
        AWS_CONFIG_FILE: "/tmp/aws_config",
        AWS_SHARED_CREDENTIALS_FILE: "/tmp/aws_credentials",
        TMPDIR: "/tmp",
        TEMP: "/tmp",
        TMP: "/tmp",
    };

    for (const [key, value] of Object.entries(envSettings)) {
        try {
            process.env[key] = value;
        } catch {
            // Fallback if env is readonly
            try {
                Object.defineProperty(process.env, key, {
                    value,
                    writable: true,
                    enumerable: true,
                    configurable: true
                });
            } catch {
                // Silent fail
            }
        }
    }
    console.log("Environment variables patched");
} catch (e) {
    console.warn("Failed to patch env vars:", e);
}

// Step 3: Patch os module methods
try {
    os.homedir = () => "/tmp";
    os.tmpdir = () => "/tmp";
    console.log("Patched os.homedir and os.tmpdir");
} catch (e) {
    console.warn("Failed to patch os module:", e);
}

// Step 4: Patch process.cwd
try {
    process.cwd = () => "/tmp";
    console.log("Patched process.cwd");
} catch (e) {
    console.warn("Failed to patch process.cwd:", e);
}

// Step 5: Re-apply nextTick patch to imported process (belt and suspenders)
try {
    process.nextTick = nextTickImpl;
    
    // Also patch any existing listeners
    if ((process as any).removeAllListeners) {
        try {
            (process as any).removeAllListeners('beforeExit');
            (process as any).removeAllListeners('exit');
        } catch {
            // Silent fail
        }
    }
    
    console.log("Patched process.nextTick");
} catch (e) {
    console.warn("Failed to patch process.nextTick:", e);
}

// Step 6: Disable event emitter registration on process
try {
    const noop = () => process;
    if ((process as any).on) {
        const originalOn = (process as any).on;
        (process as any).on = function(event: string, listener: Function) {
            // Block problematic events
            if (event === 'beforeExit' || event === 'exit' || event === 'uncaughtException') {
                console.log(`Blocked process.on('${event}') registration`);
                return process;
            }
            return originalOn.call(process, event, listener);
        };
    }
} catch (e) {
    console.warn("Failed to patch process event handlers:", e);
}

// Step 7: Global polyfills
if (typeof navigator === "undefined") {
    (globalThis as any).navigator = {
        userAgent: "Deno/Edge",
        platform: "Linux x86_64",
        languages: ["en-US"],
        onLine: true,
    };
}
if (typeof window === "undefined") {
    (globalThis as any).window = globalThis;
}

console.log("Edge runtime polyfills applied successfully.");