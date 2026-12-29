# Locator V1.0: Blueprints, Code and Every Scar

> The 4G + GPS locator V1.0 is open source now. This is what it does, why it ended up looking like this, and where a rebuild tends to get stuck.

## What it does

It's a small tracking terminal: an STM32F103 as the brain, a GPS module for position, a DHT11 for temperature and humidity, a local OLED, and a 4G module publishing to OneNET over MQTT. It reports roughly every five seconds.

![Locator V1.0 hardware: STM32F103, GPS, 4G module, DHT11 and OLED](/assets/img/projects/locator-v1.jpg)

## Demo and field test

In the video below I took it outside for a long field test and talked through the plans for V2.

https://www.bilibili.com/video/BV1UzMh6xEnK/

## Why make a custom board

The PCB is 50 × 75 mm, which fits JLCPCB's free prototyping envelope. It runs from USB-C, so a power bank or a USB-C battery pack can carry it around. A full rebuild costs about ¥100.

A few things that caught me out:

- GPS modules output degrees and minutes; convert to decimal degrees before publishing.
- Give the DHT11 enough time between reads, or it starts failing.
- MQTT reconnects need real handling; the device has to come back on its own after a dropped connection.
- Keep the OLED and serial debugging separate, or you'll start doubting yourself.

## Where the files live

Hardware and firmware are on the [JLC open-source project](https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0), under CC BY-NC-SA 4.0. The demo and field tests are on Bilibili.

The V2 list: base-station + WiFi-assisted positioning, low power, geofencing, OTA, and a smaller board. I'll write it up here when it's done.

If you're rebuilding it and get stuck, [leave me a note](/en/contact).
