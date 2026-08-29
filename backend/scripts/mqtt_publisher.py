"""Minimal open-source MQTT publisher for local demo purposes.

Publishes synthetic pressure readings to indiviz/demo/pressure so the
`mqtt`-source-type tags have something real to subscribe to without needing
an external device. Run with: python -m scripts.mqtt_publisher
"""
import asyncio
import math
import os
import time

import aiomqtt

BROKER_HOST = os.environ.get("MQTT_BROKER_HOST", "mosquitto")
BROKER_PORT = int(os.environ.get("MQTT_BROKER_PORT", "1883"))
TOPIC = "indiviz/demo/pressure"


async def main() -> None:
    start = time.monotonic()
    while True:
        try:
            async with aiomqtt.Client(hostname=BROKER_HOST, port=BROKER_PORT) as client:
                print(f"MQTT publisher connected to {BROKER_HOST}:{BROKER_PORT}, publishing to {TOPIC}")
                while True:
                    elapsed = time.monotonic() - start
                    value = 4 + 2 * math.sin(elapsed / 8.0)
                    await client.publish(TOPIC, str(round(value, 3)))
                    await asyncio.sleep(2)
        except Exception as exc:
            print(f"MQTT publisher error: {exc!r}, retrying in 5s")
            await asyncio.sleep(5)


if __name__ == "__main__":
    asyncio.run(main())
