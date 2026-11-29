import type { UseCase } from "./useCases";

/**
 * Public summary of the nabla-compose panic switch. Procedure only: no host,
 * address, key path or secret, and no claim about the live state of the homelab.
 */
const SOURCE = {
	url: "https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/runbooks/kill-switch-20261129.md",
	label: "nabla-compose kill switch runbook",
};

export const KILL_SWITCH_USE_CASE: Record<"fr" | "en", UseCase> = {
	fr: {
		id: "homelab-killswitch",
		level: "advanced",
		mechanism: "OTP HMAC-SHA1 (slot 2) / nabla-compose",
		title: "Kill switch panique du homelab",
		purpose:
			"Les deux YubiKey sont la clé de déverrouillage du désarmement (disarm) du kill switch panique du homelab nabla-compose : défi-réponse HMAC-SHA1 sur le slot 2, l'une ou l'autre des deux clés suffit. L'armement coupe l'accès public, arrête l'IA et les bots, gèle Vaultwarden et coupe la sortie réseau du NAS en gardant le canal d'administration, puis arrête les services par niveau de criticité. Seul le désarmement exige la YubiKey.",
		prerequisites:
			"Dépôt nabla-compose sur la workstation, session SSH d'administration déjà ouverte avec la YubiKey, deux clés enrôlées en slot 2 (secret conservé localement, jamais dans Git) et plan relu avec check avant toute exécution.",
		code: "# Lire le plan : lecture seule, n'exécute rien\npython3 scripts/truenas/kill-switch.py check\n\n# ACTIVER (urgence) : accès public, IA et bots, puis services par criticité\npython3 scripts/truenas/kill-switch.py arm --apply --acknowledge I_ARM_THE_HOMELAB_KILL_SWITCH\n\n# DÉSACTIVER : toucher la YubiKey quand elle le demande (l'une ou l'autre)\npython3 scripts/truenas/kill-switch.py disarm --apply",
		caution:
			"État au 29/11/2026 : enrôlement des deux clés exécuté, mais ce slot 2 est aussi celui de KeePassXC (son secret a été rétabli le jour même) ; arbitrage en attente, disarm de bout en bout non exécuté. Réservé au propriétaire : les agents automatisés n'exécutent que check. N'ajoutez pas --include-critical sauf nécessité : arrêter la couche critique impose un redémarrage physique du NAS. Au désarmement, le pare-feu est retiré et les services redémarrent en commençant par les plus critiques ; Vaultwarden se déverrouille à la main, son mot de passe maître n'est jamais automatisé. Cette fiche décrit la procédure, pas l'état en direct du homelab.",
		source: SOURCE,
	},
	en: {
		id: "homelab-killswitch",
		level: "advanced",
		mechanism: "OTP HMAC-SHA1 (slot 2) / nabla-compose",
		title: "Homelab panic kill switch",
		purpose:
			"Both YubiKeys are the unlock key for the disarm step of the nabla-compose homelab panic kill switch: HMAC-SHA1 challenge-response on slot 2, either key is enough. Arming cuts public access, stops AI and bots, freezes Vaultwarden and cuts the NAS outbound traffic while keeping the admin channel, then stops services by criticality tier. Only disarming requires the YubiKey.",
		prerequisites:
			"nabla-compose checkout on the workstation, an admin SSH session already opened with the YubiKey, two keys enrolled in slot 2 (secret kept locally, never in Git) and the plan reviewed with check before any run.",
		code: "# Read the plan: read-only, runs nothing\npython3 scripts/truenas/kill-switch.py check\n\n# ARM (emergency): public access, AI and bots, then services by criticality\npython3 scripts/truenas/kill-switch.py arm --apply --acknowledge I_ARM_THE_HOMELAB_KILL_SWITCH\n\n# DISARM: touch the YubiKey when it asks (either key works)\npython3 scripts/truenas/kill-switch.py disarm --apply",
		caution:
			"State on 29 Nov 2026: both keys were enrolled, but that slot 2 is also KeePassXC's (its secret was restored the same day); the decision is pending and the end-to-end disarm has not been run. Owner only: automated agents only run check. Do not add --include-critical unless required: stopping the critical tier needs a physical NAS restart. On disarm the firewall rule is removed and services restart most-critical first; Vaultwarden is unlocked by hand, its master password is never automated. This card documents the procedure, not the live state of the homelab.",
		source: SOURCE,
	},
};
