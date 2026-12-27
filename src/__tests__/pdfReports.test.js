import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildReportHtml, exportPdfReport, renderGraphSvg } from '../utils/pdfReports';

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///tmp/report.pdf' })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => {}),
}));

const DIRECTED_WEIGHTED = {
  directed: true,
  weighted: true,
  vertices: ['s', 'a', 'b', 't'],
  edges: [
    { from: 's', to: 'a', weight: 10 },
    { from: 's', to: 'b', weight: 10 },
    { from: 'a', to: 'b', weight: 2 },
    { from: 'a', to: 't', weight: 4 },
    { from: 'b', to: 't', weight: 9 },
  ],
};

const UNDIRECTED_WEIGHTED = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B', weight: 2 },
    { from: 'B', to: 'C', weight: 3 },
    { from: 'A', to: 'C', weight: 5 },
    { from: 'C', to: 'D', weight: 1 },
  ],
};

describe('pdfReports', () => {
  test('renderGraphSvg génère un SVG vectoriel avec les sommets et poids', () => {
    const svg = renderGraphSvg(DIRECTED_WEIGHTED);
    expect(svg).toContain('<svg');
    expect(svg).toContain('>s<');
    expect(svg).toContain('>10<');
  });

  test('buildReportHtml génère un rapport complet orienté (Analyse + Dijkstra + Flot + Coloration)', () => {
    const html = buildReportHtml({
      graph: DIRECTED_WEIGHTED,
      graphName: 'Réseau test',
      type: 'full',
      source: 's',
      destination: 't',
    });
    expect(html).toContain('Réseau test');
    expect(html).toContain('Analyse structurelle');
    expect(html).toContain('Plus Court Chemin');
    expect(html).toContain('Flot Maximal');
    expect(html).toContain('Coloration exacte');
  });

  test('buildReportHtml génère un rapport MST pour un graphe non orienté valué', () => {
    const html = buildReportHtml({
      graph: UNDIRECTED_WEIGHTED,
      graphName: 'Villes',
      type: 'mst',
    });
    expect(html).toContain('Arbre Couvrant de Poids Minimal');
    expect(html).toContain('Poids total minimal :</b> 6');
  });

  test('exportPdfReport appelle expo-print et expo-sharing', async () => {
    const uri = await exportPdfReport({
      graph: DIRECTED_WEIGHTED,
      graphName: 'Export Test',
      type: 'analyze',
    });
    expect(uri).toBe('file:///tmp/report.pdf');
    expect(Print.printToFileAsync).toHaveBeenCalled();
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///tmp/report.pdf',
      expect.objectContaining({ mimeType: 'application/pdf' })
    );
  });
});
