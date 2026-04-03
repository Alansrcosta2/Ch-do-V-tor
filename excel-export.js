import ExcelJS from 'exceljs';

export async function baixarXLSXComExcelJS(ultimoDados) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Lista');

  worksheet.columns = [
    { header: 'Convidado', key: 'convidado', width: 30 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Acompanhantes', key: 'acompanhantes', width: 18 },
    { header: 'Total Pessoas', key: 'totalPessoas', width: 16 },
    { header: 'WhatsApp', key: 'whatsapp', width: 20 },
    { header: 'Recado', key: 'recado', width: 40 },
    { header: 'Data Registro', key: 'data', width: 20 }
  ];

  let totalPessoas = 0;

  if (Array.isArray(ultimoDados)) {
    ultimoDados.forEach(item => {
      const acompNumero = Number(item.acompanhantes || 0);
      const acomp = Number.isNaN(acompNumero) || acompNumero < 0 ? 0 : acompNumero;
      const vai = item.status === 'sim';
      const totalLinha = vai ? 1 + acomp : 0;

      if (vai) {
        totalPessoas += totalLinha;
      }

      worksheet.addRow({
        convidado: item.name || '',
        status: vai ? 'Confirmado' : 'Não poderá ir',
        acompanhantes: acomp,
        totalPessoas: totalLinha,
        whatsapp: item.whatsapp || '',
        recado: item.observacao || '-',
        data: item.created_at
          ? new Date(item.created_at).toLocaleString('pt-BR')
          : ''
      });
    });
  }

  worksheet.addRow({});
  worksheet.addRow({
    convidado: 'Total de pessoas esperadas (geral)',
    totalPessoas: totalPessoas
  });

  const colAcomp = worksheet.getColumn('acompanhantes');
  const colTotal = worksheet.getColumn('totalPessoas');
  colAcomp.alignment = { horizontal: 'center' };
  colTotal.alignment = { horizontal: 'center' };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob(
    [buffer],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
  );

  const dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lista-Convidados-${dataAtual}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
