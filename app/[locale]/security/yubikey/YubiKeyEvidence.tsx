import type { AppLocale } from "@/i18n/routing";
import styles from "./YubiKeyEvidence.module.css";

// Historical, redacted operator reports only. The source repository is public,
// but these labels are not a live inventory, device state or recovery proof.
// Runbooks are pinned to a master commit; the kill switch note lives on a Draft
// PR branch, so it is pinned to its own commit until that PR is merged.
const upstreamCommit = "7d5dbee16e91c1cb3ae5ceb9657ec37bb96cfdd0";
const repoRoot = "https://github.com/AlbanAndrieu/nabla-yubikey";
const runbookRoot = `${repoRoot}/blob/${upstreamCommit}/docs/runbooks`;
const repoPull = "https://github.com/AlbanAndrieu/nabla-yubikey/pull/1";
const killSwitchDoc = `${repoRoot}/blob/29a5794e28f1c80b0b567a909de7de0dfb45c2da/docs/workstation-yubikey-full-capabilities.md#kill-switch-homelab-disarm-par-yubikey`;

const evidence = {
	fr: {
		title: "Dernières preuves et reprise",
		intro:
			"État déclaré dans nabla-yubikey au 29 novembre 2026, avec les contrôles du 31 octobre au 4 novembre. Ce n’est pas une télémétrie en direct : un contrôle GO ne garantit pas qu’une sauvegarde est restaurable.",
		updated: "Source datée : 29/11/2026",
		results: [
			{
				id: "keepassxc",
				tone: "verified",
				label: "Coffre KeePassXC",
				state: "Validé sur les deux clés",
				explanation:
					"Ouverture du coffre avec OTP 2 HMAC-SHA1 sur chaque clé seule. Après le rétablissement du slot 2 le 29/11, la copie NAS s’ouvre de nouveau (attesté par le propriétaire) et la copie Dropbox avec l’une des clés.",
				href: `${runbookRoot}/keepassxc.md`,
			},
			{
				id: "ssh",
				tone: "verified",
				label: "SSH FIDO2",
				state: "Validé pour GitHub",
				explanation:
					"GitHub accepte chaque clé seule : la principale le 31/10, la secondaire le 01/11. Le serveur TrueNAS refusait encore les clés SSH FIDO2 le 03/11. Un correctif du démarrage de l’agent SSH sous Wayland est documenté.",
				href: `${runbookRoot}/ssh-fido2.md`,
			},
			{
				id: "applets",
				tone: "partial",
				label: "Applets PIV, OpenPGP et NFC",
				state: "Configuré, principale à rejouer",
				explanation:
					"Le 04/11, NFC restreint (PIV et OpenPGP coupés en NFC) et YubiHSM Auth désactivé sur les deux clés. Sonde GO sur la secondaire ; à rejouer sur la principale branchée seule. Aucun emplacement de clé OpenPGP rempli sur la carte inspectée le 31/10.",
				href: `${runbookRoot}/inventaire-applets.md`,
			},
			{
				id: "accounts",
				tone: "partial",
				label: "Comptes et passkeys",
				state: "GitHub validé",
				explanation:
					"Les deux clés sont des passkeys GitHub (attesté le 01/11). Pour les autres services, l’enregistrement des deux clés est seulement déclaré par l’opérateur et AWS reste à faire. Vaultwarden passe de Yubico OTP à WebAuthn (guide du 04/11). Aucun compte TOTP n’est commun aux deux clés.",
				href: `${runbookRoot}/vaultwarden-webauthn.md`,
			},
			{
				id: "recovery",
				tone: "pending",
				label: "Reprise et sauvegardes",
				state: "À compléter",
				explanation:
					"Le fichier clé KeePassXC a une copie hors ligne (archive age relue le 01/11) et une copie sur l’USB d’escrow chiffrée ; les copies chiffrées locale et NAS sont identiques (03/11). Une restauration complète n’est pas démontrée.",
				href: null,
			},
			{
				id: "killswitch",
				tone: "pending",
				label: "Kill switch du homelab",
				state: "Slot 2 à arbitrer",
				explanation:
					"Enrôlement des deux clés exécuté le 29/11 (attesté par le propriétaire). Ce slot 2 est aussi celui de KeePassXC : son secret a été rétabli le jour même, donc les secrets enregistrés pour le disarm ne correspondent plus et l’arbitrage est en attente. Disarm de bout en bout avec une vraie clé : non exécuté (NOT_RUN).",
				href: killSwitchDoc,
			},
		],
		moreTitle: "Comment revérifier sans modifier une clé ?",
		more: "Depuis un checkout de nabla-yubikey, une seule clé branchée à la fois. Les commandes n’entrent aucun PIN et ne déverrouillent aucun coffre. GO indique uniquement que les contrôles exécutés sont satisfaits.",
		nextTitle: "Où retrouver la provenance et les prochaines étapes ?",
		links: [
			{
				label: "Runbook KeePassXC — coffre et fichier clé",
				href: `${runbookRoot}/keepassxc.md`,
			},
			{
				label: "Runbook SSH FIDO2 — création et récupération du handle",
				href: `${runbookRoot}/ssh-fido2.md`,
			},
			{
				label: "Inventaire des applets et compteurs",
				href: `${runbookRoot}/inventaire-applets.md`,
			},
			{
				label: "Vaultwarden — de Yubico OTP vers WebAuthn",
				href: `${runbookRoot}/vaultwarden-webauthn.md`,
			},
			{
				label: "Kill switch du homelab — slot 2 et enrôlement (PR #6, Draft)",
				href: killSwitchDoc,
			},
			{
				label: "PRA age/SOPS et copies sur TrueNAS",
				href: "https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/runbooks/sops-age-usb-disaster-recovery.md",
			},
		],
		pullLabel: "Migration terminée : nabla-yubikey PR #1 (fusionnée)",
		safety:
			"Les runbooks sont épinglés sur un commit de master ; la note du kill switch l’est sur la PR #6, encore en Draft. Ne jamais publier de série, PIN, empreinte privée, nom de coffre ou fichier d’export dans le site.",
	},
	en: {
		title: "Latest evidence and recovery",
		intro:
			"State recorded in nabla-yubikey as of 29 November 2026, with the checks run from 31 October to 4 November. This is not live telemetry: a GO diagnostic does not prove a backup can be restored.",
		updated: "Recorded: 29 Nov 2026",
		results: [
			{
				id: "keepassxc",
				tone: "verified",
				label: "KeePassXC vault",
				state: "Verified with both keys",
				explanation:
					"Vault opened using OTP slot 2 HMAC-SHA1 on each key alone. After slot 2 was restored on 29 Nov, the NAS copy opens again (attested by the owner) and the Dropbox copy opens with one of the keys.",
				href: `${runbookRoot}/keepassxc.md`,
			},
			{
				id: "ssh",
				tone: "verified",
				label: "FIDO2 SSH",
				state: "Verified for GitHub",
				explanation:
					"GitHub accepts each key on its own: the primary on 31 Oct, the backup on 1 Nov. The TrueNAS server still refused the FIDO2 SSH keys on 3 Nov. A fix for the SSH agent starting without a display under Wayland is documented.",
				href: `${runbookRoot}/ssh-fido2.md`,
			},
			{
				id: "applets",
				tone: "partial",
				label: "PIV, OpenPGP and NFC applets",
				state: "Configured, primary to replay",
				explanation:
					"On 4 Nov, NFC was restricted (PIV and OpenPGP off over NFC) and YubiHSM Auth disabled on both keys. The probe is GO on the backup; it still has to be replayed on the primary connected alone. No OpenPGP key slot was filled on the device inspected on 31 Oct.",
				href: `${runbookRoot}/inventaire-applets.md`,
			},
			{
				id: "accounts",
				tone: "partial",
				label: "Accounts and passkeys",
				state: "GitHub verified",
				explanation:
					"Both keys are GitHub passkeys (attested on 1 Nov). For other services, registering both keys is only declared by the operator, and AWS is still to do. Vaultwarden is moving from Yubico OTP to WebAuthn (guide of 4 Nov). No TOTP account is shared by the two keys.",
				href: `${runbookRoot}/vaultwarden-webauthn.md`,
			},
			{
				id: "recovery",
				tone: "pending",
				label: "Backup and recovery",
				state: "Incomplete",
				explanation:
					"The KeePassXC key file has an offline copy (age archive read back on 1 Nov) and a copy on the encrypted escrow USB; the local and NAS encrypted copies are identical (3 Nov). A full restore is not proven.",
				href: null,
			},
			{
				id: "killswitch",
				tone: "pending",
				label: "Homelab kill switch",
				state: "Slot 2 to be arbitrated",
				explanation:
					"Both keys were enrolled on 29 Nov (attested by the owner). That slot 2 is also KeePassXC's: its secret was restored the same day, so the secrets recorded for the disarm no longer match and the decision is pending. End-to-end disarm with a real key: not run (NOT_RUN).",
				href: killSwitchDoc,
			},
		],
		moreTitle: "How to recheck without changing either key",
		more: "From a nabla-yubikey checkout, with one YubiKey connected at a time. These commands do not enter a PIN or unlock a vault. GO only applies to the checks performed.",
		nextTitle: "Where to find source evidence and next steps",
		links: [
			{
				label: "KeePassXC runbook — vault and key file",
				href: `${runbookRoot}/keepassxc.md`,
			},
			{
				label: "FIDO2 SSH runbook — creation and handle recovery",
				href: `${runbookRoot}/ssh-fido2.md`,
			},
			{
				label: "Applet inventory and retry counters",
				href: `${runbookRoot}/inventaire-applets.md`,
			},
			{
				label: "Vaultwarden — from Yubico OTP to WebAuthn",
				href: `${runbookRoot}/vaultwarden-webauthn.md`,
			},
			{
				label: "Homelab kill switch — slot 2 and enrolment (PR #6, Draft)",
				href: killSwitchDoc,
			},
			{
				label: "age/SOPS disaster recovery and TrueNAS copies",
				href: "https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/runbooks/sops-age-usb-disaster-recovery.md",
			},
		],
		pullLabel: "Migration done: nabla-yubikey PR #1 (merged)",
		safety:
			"Runbooks are pinned to a master commit; the kill switch note is pinned to PR #6, still a Draft. Never expose serial numbers, PINs, private fingerprints, vault names or export files on the website.",
	},
} as const;

export default function YubiKeyEvidence({
	locale,
}: Readonly<{ locale: AppLocale }>) {
	const t = evidence[locale];
	return (
		<section
			id="yubikey-evidence"
			className={styles.section}
			aria-labelledby="yubikey-evidence-title"
		>
			<h2 id="yubikey-evidence-title">{t.title}</h2>
			<p className={styles.intro}>{t.intro}</p>
			<p className={styles.date}>
				<time dateTime="2026-11-29">{t.updated}</time>
			</p>
			<div className={styles.cards}>
				{t.results.map((item) => (
					<article className={styles.card} key={item.id}>
						<h3>{item.label}</h3>
						<p className={styles.state} data-tone={item.tone}>
							{item.state}
						</p>
						<p>{item.explanation}</p>
						{item.href ? (
							<a href={item.href} target="_blank" rel="noopener noreferrer">
								{locale === "fr" ? "Voir le runbook" : "Read the runbook"}
							</a>
						) : null}
					</article>
				))}
			</div>
			<details className={styles.details}>
				<summary>{t.moreTitle}</summary>
				<p>{t.more}</p>
				<pre className={styles.commands} tabIndex={0} aria-label={t.moreTitle}>
					<code>
						{[
							"just dependencies-readonly",
							"just applets-readonly",
							"just ssh-fido2-readonly",
							"just keepassxc-readonly",
						].join("\n")}
					</code>
				</pre>
			</details>
			<details className={styles.details}>
				<summary>{t.nextTitle}</summary>
				<ul>
					{t.links.map((link) => (
						<li key={link.href}>
							<a href={link.href} target="_blank" rel="noopener noreferrer">
								{link.label}
							</a>
						</li>
					))}
				</ul>
				<p>
					<a href={repoPull} target="_blank" rel="noopener noreferrer">
						{t.pullLabel}
					</a>
				</p>
				<p>{t.safety}</p>
			</details>
		</section>
	);
}
