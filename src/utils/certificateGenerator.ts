import type { SevakTier } from '../services/rewardService';

export function generateSevakCertificateDataUrl(params: {
  citizenName: string;
  tier: SevakTier;
  totalReports: number;
  totalScans: number;
}): string {
  const { citizenName, tier, totalReports, totalScans } = params;

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 850;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm parchment background
  ctx.fillStyle = '#F8F4EE';
  ctx.fillRect(0, 0, 1200, 850);

  // Outer chocolate frame
  ctx.strokeStyle = '#3E2723';
  ctx.lineWidth = 18;
  ctx.strokeRect(28, 28, 1144, 794);

  // Inner caramel gold border
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, 1096, 746);

  // Top header badge
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(420, 82, 360, 46);
  ctx.fillStyle = '#FCD34D';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CIVICLENS AI · OFFICIAL RECOGNITION', 600, 112);

  // Certificate Title
  ctx.fillStyle = '#2B1D19';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('CERTIFICATE OF CIVIC SERVICE', 600, 210);

  ctx.fillStyle = '#6D4C41';
  ctx.font = '24px sans-serif';
  ctx.fillText('THIS HONOR IS PROUDLY PRESENTED TO', 600, 275);

  // Citizen Name
  ctx.fillStyle = '#5D3A2E';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(citizenName.toUpperCase(), 600, 355);

  // Divider under name
  ctx.strokeStyle = '#D6C7B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, 380);
  ctx.lineTo(940, 380);
  ctx.stroke();

  // Award Tier Title
  ctx.fillStyle = '#2B1D19';
  ctx.font = '24px sans-serif';
  ctx.fillText('FOR ACTIVE CIVIC PARTICIPATION AND EARNING THE TITLE OF', 600, 440);

  ctx.fillStyle = tier === 'Senior Civic Sevak' ? '#B45309' : '#059669';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(tier.toUpperCase(), 600, 505);

  // Stats summary
  const dailyAllowance = tier === 'Senior Civic Sevak' ? 'UNLIMITED CREDITS/DAY' : '50 CREDITS/DAY';
  ctx.fillStyle = '#4E342E';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    `Verified Contributions: ${totalReports} Civic Reports  ·  ${totalScans} AI Scans  ·  Reward: ${dailyAllowance}`,
    600,
    575
  );

  // Footer details
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const certId = `SEVAK-${totalReports >= 11 ? 'SR' : 'JR'}-${dateStr.replace(/\s+/g, '').toUpperCase()}`;

  ctx.fillStyle = '#6D4C41';
  ctx.font = '18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`Issued On: ${dateStr}`, 110, 720);

  ctx.textAlign = 'right';
  ctx.fillText(`Certificate ID: ${certId}`, 1090, 720);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3E2723';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CivicLens AI Citizen Accountability Program', 600, 720);

  return canvas.toDataURL('image/png');
}
