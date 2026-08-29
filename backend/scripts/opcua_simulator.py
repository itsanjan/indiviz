"""Minimal open-source OPC-UA server for local demo purposes.

Exposes one variable node (Temperature, ns=2;i=2) that oscillates, so the
`opcua`-source-type tags have something real to subscribe to without needing
external hardware. Run with: python -m scripts.opcua_simulator
"""
import asyncio
import math
import time

from asyncua import Server, ua


async def main() -> None:
    server = Server()
    await server.init()
    server.set_endpoint("opc.tcp://0.0.0.0:4840/freeopcua/server/")

    uri = "http://indiviz.local/opcua-sim"
    idx = await server.register_namespace(uri)

    objects = server.get_objects_node()
    demo = await objects.add_object(idx, "Demo")
    temperature = await demo.add_variable(ua.NodeId(2, idx), "Temperature", 20.0)
    await temperature.set_writable()

    start = time.monotonic()
    async with server:
        print("OPC-UA simulator running at opc.tcp://0.0.0.0:4840/freeopcua/server/")
        while True:
            elapsed = time.monotonic() - start
            value = 60 + 40 * math.sin(elapsed / 15.0)
            await temperature.write_value(value)
            await asyncio.sleep(1)


if __name__ == "__main__":
    asyncio.run(main())
