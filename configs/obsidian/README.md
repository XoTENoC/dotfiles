# Obsidian config

A copy of a vault's `.obsidian/` folder: settings, hotkeys, the Catppuccin theme, and the Style Settings and Self-hosted LiveSync plugins.

It is **copied** into a vault, not linked by bombadil. Each vault keeps its own `.obsidian/`, and Obsidian rewrites these files while it runs.

Left out on purpose:
- `plugins/obsidian-livesync/data.json`: it holds the CouchDB URL, username, password and encryption passphrase, and this repo is public. Set LiveSync up again on each machine (step 4).
- `workspace.json` / `workspace-mobile.json`: open tabs and pane layout. Obsidian recreates them.

## Install (steps for an agent)

1. **Install Obsidian** if `obsidian` is not on PATH:
   - Arch: `sudo pacman -S obsidian`
   - macOS: `brew install --cask obsidian`

2. **Find the vault.** Ask the user which folder the vault is in if you don't know. Below, `VAULT` is its absolute path. If the folder has no `.obsidian/`, open it in Obsidian once ("Open folder as vault") so it becomes a vault, then quit Obsidian.

3. **Quit Obsidian, then copy the config in.** Obsidian overwrites these files on exit, so it must not be running:
   ```bash
   pkill -x obsidian || true
   mkdir -p "$VAULT/.obsidian"
   cp -r ~/dotfiles/configs/obsidian/. "$VAULT/.obsidian/"
   rm "$VAULT/.obsidian/README.md"
   ```
   This overwrites any matching settings already in the vault. If the vault already has its own `.obsidian/`, ask the user before you copy anything.

4. **Hand LiveSync over to the user.** Do not invent or look for credentials. Tell the user to open Obsidian, choose "Trust author and enable plugins" if it asks, then go to Settings → Self-hosted LiveSync and either paste their Setup URI or enter their CouchDB server, username, password and passphrase.

5. **Check it worked.** Reopen the vault. The Catppuccin theme should be active (Settings → Appearance), and Style Settings and LiveSync should be listed under Settings → Community plugins.

## Updating this copy

After changing settings in Obsidian, copy them back (leave out the LiveSync secrets):
```bash
src=~/NuggsVault/.obsidian; dst=~/dotfiles/configs/obsidian
cp $src/{app,appearance,canvas,community-plugins,core-plugins,graph,hotkeys,templates}.json $dst/
cp -r $src/plugins/obsidian-style-settings $dst/plugins/
cp $src/plugins/obsidian-livesync/{main.js,manifest.json,styles.css} $dst/plugins/obsidian-livesync/
```
