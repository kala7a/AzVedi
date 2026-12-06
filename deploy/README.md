# Deploying to azvedi.bg

The game is static files. nginx on the VPS serves them from
`/var/www/azvedi`, next to the other site already running there, and
`.github/workflows/deploy-vps.yml` builds and uploads a new version on every
push to `main`. The GitHub Pages deploy keeps running alongside it.

The upload uses an SSH key that can do one thing only: rsync into
`/var/www/azvedi` (enforced on the server by `rrsync`). It can't open a
shell, read anything else, or touch the other site.

## One-time server setup

Run these as root on the VPS (Ubuntu 24.04).

### 1. Swap

The VPS has 2 GB of memory and no swap. The game needs neither, but a
backend with a database later will, and a little swap stops one memory
spike from killing a process.

```sh
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### 2. Deploy user and folder

```sh
apt install -y rsync
adduser --system --group --shell /bin/sh --home /home/azvedi-deploy azvedi-deploy
install -d -o azvedi-deploy -g azvedi-deploy -m 755 /var/www/azvedi
```

### 3. Deploy key

```sh
ssh-keygen -t ed25519 -N '' -C 'github-actions azvedi deploy' -f /root/azvedi_deploy
install -d -o azvedi-deploy -g azvedi-deploy -m 700 /home/azvedi-deploy/.ssh
echo "command=\"/usr/bin/rrsync /var/www/azvedi\",restrict $(cat /root/azvedi_deploy.pub)" \
  > /home/azvedi-deploy/.ssh/authorized_keys
chown azvedi-deploy:azvedi-deploy /home/azvedi-deploy/.ssh/authorized_keys
chmod 600 /home/azvedi-deploy/.ssh/authorized_keys
```

Check that the key gets in (a dry run, nothing is copied):

```sh
rsync -n -e 'ssh -i /root/azvedi_deploy -o StrictHostKeyChecking=accept-new' \
  /etc/hostname azvedi-deploy@127.0.0.1:./ && echo OK
```

If it's refused, see whether SSH only lets in certain users:
`sshd -T | grep -iE 'allowusers|allowgroups'`. If it prints a list,
add `azvedi-deploy` to it.

### 4. nginx

```sh
curl -fsSL https://raw.githubusercontent.com/kala7a/AzVedi/main/deploy/nginx/azvedi.bg.conf \
  -o /etc/nginx/sites-available/azvedi.bg
ln -s /etc/nginx/sites-available/azvedi.bg /etc/nginx/sites-enabled/azvedi.bg
nginx -t && systemctl reload nginx
```

`nginx -t` checks the whole configuration first; if it reports an error,
nothing is reloaded and the other site carries on as it was.

### 5. HTTPS

Only once `azvedi.bg` points at the server (`getent hosts azvedi.bg` shows
the server's IP), since Let's Encrypt checks the domain from outside:

```sh
apt install -y certbot python3-certbot-nginx
certbot --nginx -d azvedi.bg -d www.azvedi.bg --redirect
```

certbot adds the HTTPS parts to `/etc/nginx/sites-available/azvedi.bg` and
renews the certificate by itself.

## GitHub secrets

In the repo: Settings → Secrets and variables → Actions → New repository
secret.

| Name | Value |
|---|---|
| `VPS_HOST` | the server's IP address |
| `VPS_SSH_KEY` | the output of `cat /root/azvedi_deploy` (all of it, including the `BEGIN` and `END` lines) |
| `VPS_KNOWN_HOSTS` | the output of `ssh-keyscan -t ed25519 <the server's IP>`, run on the VPS |

Once `VPS_SSH_KEY` is saved, delete the private key from the server; it's
only needed in GitHub:

```sh
shred -u /root/azvedi_deploy
```

The server's address is kept out of this repo on purpose: with Cloudflare's
proxy on, it would otherwise give away the address the proxy hides.

Then Actions → "Deploy to azvedi.bg" → Run workflow. Until the three
secrets exist, the workflow skips the upload rather than failing.

## Cloudflare

DNS for azvedi.bg is on Cloudflare, with the records set to "DNS only" (grey
cloud), so visitors reach the VPS directly. To put Cloudflare's proxy in
front later, switch the records to "Proxied" (orange) only after step 5,
and set SSL/TLS to **Full (strict)** at the same time. The deploy reaches
the server by its IP, so it's unaffected either way.
