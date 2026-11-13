export default function handler(req, res) {
  res.status(200).json({
    status: 'online',
    app: 'SCADA Report Manager',
    organization: 'South Bihar Power Distribution Co. Ltd. (SBPDCL)',
    area: 'PESU Area, Patna',
    engine: 'Browser-Side ExcelJS Engine',
    payloadLimit: 'None (Client-Side In-Memory Processing)',
    timestamp: new Date().toISOString(),
  });
}

