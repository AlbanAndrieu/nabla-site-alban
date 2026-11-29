import type { UseCase } from "./useCases";

/**
 * Public summary of the nabla-compose panic switch. Procedure only: no host,
 * address, key path or secret, and no claim about the live state of the homelab.
 * The runbook is pinned to the head of nabla-compose PR #473 (Draft) until merged.
 */
const SOURCE = {
	url: "https://github.com/AlbanAndrieu/nabla-compose/blob/fcc47044bcff7fd720787c652db9121f5c4f6f80/docs/runbooks/kill-switch-20261129.md",
	label: "nabla-compose kill switch runbook (PR #473)",
};

export const KILL_SWITCH_USE_CASE: Record<"fr" | "en", UseCase> = {
	fr: {
		id: "homelab-killswitch",
		level: "advanced",
		mechanism: "FIDO2 / signature SSH-sk / nabla-compose",
		title: "Kill switch panique du homelab",
		purpose:
			"Les deux YubiKey sont la clé de déverrouillage du désarmement (disarm) du kill switch panique du homelab nabla-compose : signature FIDO2 d'un défi aléatoire avec l'une des clés SSH-sk existantes, PIN et toucher exigés par la clé, l'une ou l'autre suffit. Le vérifieur ne garde que les clés publiques et le slot 2 reste à KeePassXC. L'armement coupe l'accès public, arrête l'IA et les bots, gèle Vaultwarden et coupe la sortie réseau du NAS en gardant le canal d'administration, puis arrête les services par niveau de criticité. Seul le désarmement exige la YubiKey.",
		prerequisites:
			"Dépôt nabla-compose sur la workstation avec son environnement virtuel, clés SSH-sk créées avec verify-required et enrôlées par enroll (clés publiques seulement, rien n'est écrit sur la YubiKey), session SSH d'administration déjà ouverte avec la YubiKey et plan relu avec check avant toute exécution.",
		code: "# Lire le plan : lecture seule, n'exécute rien\npython3 scripts/truenas/kill-switch.py check\n\n# Tester la porte YubiKey seule, sans rien exécuter d'autre (PIN + toucher)\npython3 scripts/truenas/kill-switch.py unlock-test\n\n# ACTIVER (urgence) : accès public, IA et bots, puis services par criticité\npython3 scripts/truenas/kill-switch.py arm --apply --acknowledge I_ARM_THE_HOMELAB_KILL_SWITCH\n\n# DÉSACTIVER : PIN puis toucher de la YubiKey (l'une ou l'autre)\npython3 scripts/truenas/kill-switch.py disarm --apply",
		caution:
			"État au 29/11/2026 : unlock-test réussi avec chaque clé seule (PIN et toucher observés par le propriétaire) ; arm et disarm n'ont jamais été lancés sur le homelab. Réservé au propriétaire : les agents automatisés n'exécutent que check. N'ajoutez pas --include-critical sauf nécessité : arrêter la couche critique impose un redémarrage physique du NAS. Au désarmement, le pare-feu est retiré et les services redémarrent en commençant par les plus critiques ; Vaultwarden se déverrouille à la main, son mot de passe maître n'est jamais automatisé. Cette fiche décrit la procédure, pas l'état en direct du homelab.",
		source: SOURCE,
	},
	en: {
		id: "homelab-killswitch",
		level: "advanced",
		mechanism: "FIDO2 / SSH-sk signature / nabla-compose",
		title: "Homelab panic kill switch",
		purpose:
			"Both YubiKeys are the unlock key for the disarm step of the nabla-compose homelab panic kill switch: a FIDO2 signature of a random challenge with one of the existing SSH-sk keys, PIN and touch required by the key, either key is enough. The verifier keeps public keys only and slot 2 stays with KeePassXC. Arming cuts public access, stops AI and bots, freezes Vaultwarden and cuts the NAS outbound traffic while keeping the admin channel, then stops services by criticality tier. Only disarming requires the YubiKey.",
		prerequisites:
			"nabla-compose checkout on the workstation with its virtualenv, SSH-sk keys created with verify-required and enrolled with enroll (public keys only, nothing is written to the YubiKey), an admin SSH session already opened with the YubiKey and the plan reviewed with check before any run.",
		code: "# Read the plan: read-only, runs nothing\npython3 scripts/truenas/kill-switch.py check\n\n# Test the YubiKey gate alone, runs nothing else (PIN + touch)\npython3 scripts/truenas/kill-switch.py unlock-test\n\n# ARM (emergency): public access, AI and bots, then services by criticality\npython3 scripts/truenas/kill-switch.py arm --apply --acknowledge I_ARM_THE_HOMELAB_KILL_SWITCH\n\n# DISARM: PIN then YubiKey touch (either key works)\npython3 scripts/truenas/kill-switch.py disarm --apply",
		caution:
			"State on 29 Nov 2026: unlock-test passed with each key alone (PIN and touch observed by the owner); arm and disarm have never been run on the homelab. Owner only: automated agents only run check. Do not add --include-critical unless required: stopping the critical tier needs a physical NAS restart. On disarm the firewall rule is removed and services restart most-critical first; Vaultwarden is unlocked by hand, its master password is never automated. This card documents the procedure, not the live state of the homelab.",
		source: SOURCE,
	},
};
