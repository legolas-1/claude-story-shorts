---
description: Install and check everything the kit needs
---
Get this kit ready to make videos.

1. Run `./setup.sh` and read its output.
2. For every line marked `MISS`, tell the user in plain words what to install and how (one step at a time), then run `./setup.sh` again.
3. If the only thing missing is the key in `.env`: tell the user to open `.env` and paste their ElevenLabs API key after `ELEVENLABS_API_KEY=`. Never ask them to paste the key into the chat, and never print the file.
4. When `./ricks setup` shows no `MISS` line, say the kit is ready and offer two next steps: render the example (`./ricks render 21_upside_down_cannon test`) or start a video with `/make-short <idea>`.
