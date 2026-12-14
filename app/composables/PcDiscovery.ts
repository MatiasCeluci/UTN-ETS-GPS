/**
 * Finds the PC running the TruckNav bridge on the local network by trying
 * a WebSocket connection to port 30001 on every address of likely subnets.
 * Subnets already used before are tried first, then the usual home-router
 * ranges (192.168.0.x, 192.168.1.x, 192.168.100.x, 10.0.0.x).
 */
const BRIDGE_PORT = 30001;
const COMMON_SUBNETS = ["192.168.0", "192.168.1", "192.168.100", "10.0.0"];

function probe(ip: string, timeoutMs: number): Promise<boolean> {
    return new Promise((resolve) => {
        let done = false;
        let ws: WebSocket | null = null;
        const finish = (ok: boolean) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            if (ws) {
                ws.onopen = null;
                ws.onerror = null;
                ws.onclose = null;
                try {
                    ws.close();
                } catch {}
            }
            resolve(ok);
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
        try {
            ws = new WebSocket(`ws://${ip}:${BRIDGE_PORT}`);
            ws.onopen = () => finish(true);
            ws.onerror = () => finish(false);
            ws.onclose = () => finish(false);
        } catch {
            finish(false);
        }
    });
}

export function subnetOf(ip: string): string | null {
    const m = ip.trim().match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/);
    return m ? m[1]! : null;
}

export async function discoverPc(
    knownIPs: string[],
    opts: { signal?: { cancelled: boolean }; concurrency?: number } = {},
): Promise<string | null> {
    const concurrency = opts.concurrency ?? 48;
    const subnets: string[] = [];
    for (const ip of knownIPs) {
        const s = subnetOf(ip);
        if (s && !subnets.includes(s)) subnets.push(s);
    }
    for (const s of COMMON_SUBNETS) if (!subnets.includes(s)) subnets.push(s);

    // Known IPs themselves first (fast path), then each subnet sweep.
    for (const ip of knownIPs) {
        if (opts.signal?.cancelled) return null;
        if (await probe(ip, 1200)) return ip;
    }

    for (const subnet of subnets) {
        const hosts = Array.from({ length: 254 }, (_, i) => `${subnet}.${i + 1}`);
        let found: string | null = null;
        let next = 0;
        const worker = async () => {
            while (!found && !opts.signal?.cancelled && next < hosts.length) {
                const ip = hosts[next++]!;
                if (await probe(ip, 1500)) found = found ?? ip;
            }
        };
        await Promise.all(Array.from({ length: concurrency }, worker));
        if (found) return found;
        if (opts.signal?.cancelled) return null;
    }
    return null;
}
