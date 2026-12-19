# Setting up these dotfiles on macOS

This repo sets up three tools: **Alacritty** (terminal), **tmux** and **Neovim** (LazyVim).
[toml-bombadil](https://github.com/oknozor/toml-bombadil) links the configs into place.

## 1. Install the tools

Install [Homebrew](https://brew.sh) if you don't have it, then:

```bash
xcode-select --install            # git, compilers (skip if already installed)
brew install tmux neovim ripgrep fd lazygit node
brew install --cask alacritty font-jetbrains-mono-nerd-font
```

- `ripgrep`, `fd`, `lazygit` and `node` are used by LazyVim (search, file picker, git UI, some language servers).
- Alacritty's config expects the **JetBrainsMono Nerd Font**; without it icons show as boxes.

Install Rust and bombadil:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # accept defaults
source "$HOME/.cargo/env"
cargo install toml-bombadil
```

## 2. Clone and link

The repo **must** live at `~/dotfiles` (`bombadil.toml` says `dotfiles_dir = "dotfiles"`).

```bash
git clone https://github.com/XoTENoC/dotfiles.git ~/dotfiles
cd ~/dotfiles
bombadil install ~/dotfiles   # registers this repo with bombadil
bombadil link                 # creates the symlinks
```

`bombadil link` builds a copy in `~/dotfiles/.dots/` and links:

| Config | Linked to |
| --- | --- |
| `configs/alacritty` | `~/.config/alacritty` |
| `configs/tmux/tmux.conf` | `~/.tmux.conf` |
| `configs/nvim` | `~/.config/nvim` |

If any of those already exist on the Mac, move them aside first
(e.g. `mv ~/.config/nvim ~/.config/nvim.bak`), or bombadil won't replace them.

The post-hook clones tpm (tmux plugin manager) into `~/.tmux/plugins/tpm`.

## 3. First run

1. **Alacritty**: open it from Applications. The first time, macOS may block it:
   System Settings → Privacy & Security → *Open Anyway*.
2. **tmux**: run `tmux`, then press `Ctrl+a` then `I` (capital i) to install plugins
   (catppuccin theme, tmux-sensible, tmux-yank). The prefix is **Ctrl+a**, not Ctrl+b.
3. **Neovim**: run `nvim`. LazyVim installs its plugins on first start using the
   versions pinned in `lazy-lock.json`. Wait for it to finish, then restart `nvim`.

## 4. Mac-specific tweaks (optional)

These aren't in the repo; add them to `configs/alacritty/alacritty.toml` if wanted
(or keep a Mac-only copy if they'd hurt on Linux).

- **Option key as Alt** – needed for Alt shortcuts in tmux/Neovim:
  ```toml
  [window]
  option_as_alt = "Both"
  ```
- **Font size** – `size = 11.0` is small on a Retina screen; try `14.0`.
- **Window decorations** – `decorations = "None"` hides the title bar and traffic-light
  buttons. Use `"Buttonless"` to keep a draggable title bar on macOS.

## Editing configs later

The symlinks point at `~/dotfiles/.dots/configs/...`, which bombadil generates.
**Edit the files in `~/dotfiles/configs/`**, then run `bombadil link` again.
Edits made directly to `~/.config/nvim` etc. land in `.dots/` (git-ignored) and
won't be committed.

## Known quirks

- `tmux.conf` has a line `run '~/.config/tmux/plugins/catppuccin-tmux/catppuccin.tmux'`.
  That path doesn't exist (tpm installs to `~/.tmux/plugins/`), so tmux may print an
  error on start. The theme still loads through tpm; the line can be deleted.
- `configs/nvim/lua/changi/` and `configs/nvim/plugin/packer_compiled.lua` are left
  over from an older packer.nvim setup. LazyVim doesn't use them.
  `packer_compiled.lua` has Linux paths (`/home/yuno/...`) in it but runs inside
  `pcall`, so it shouldn't break anything. Delete both if Neovim shows packer errors.
