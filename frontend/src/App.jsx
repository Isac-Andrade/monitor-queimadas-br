import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import 'leaflet/dist/leaflet.css'
import './App.css'

const API = 'http://localhost:8080/api'

function raioPorFrp(frp) {
    if (frp == null) return 3
    return Math.min(4 + Math.sqrt(frp) * 0.6, 16)
}

function Grafico({ titulo, dados, cor }) {
    return (
        <section className="grafico">
            <h2>{titulo}</h2>
            <ResponsiveContainer width="100%" height={dados.length * 28 + 20}>
                <BarChart data={dados} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="nome" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total" fill={cor} />
                </BarChart>
            </ResponsiveContainer>
        </section>
    )
}

async function buscar(caminho) {
    const resposta = await fetch(`${API}${caminho}`)
    if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`)
    return resposta.json()
}

export default function App() {
    const [focos, setFocos] = useState([])
    const [porEstado, setPorEstado] = useState([])
    const [porBioma, setPorBioma] = useState([])
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState(null)

    useEffect(() => {
        Promise.all([
            buscar('/focos'),
            buscar('/focos/por-estado'),
            buscar('/focos/por-bioma'),
        ])
            .then(([f, e, b]) => {
                setFocos(f)
                setPorEstado(e.slice(0, 8))
                setPorBioma(b)
            })
            .catch((e) => setErro(e.message))
            .finally(() => setCarregando(false))
    }, [])

    return (
        <div className="app">
            <header className="topo">
                <h1>Monitor de Queimadas</h1>
                {carregando && <span>Carregando...</span>}
                {erro && <span>Não foi possível carregar: {erro}</span>}
                {!carregando && !erro && <span>{focos.length} focos no mapa</span>}
            </header>

            <div className="conteudo">
                <MapContainer className="mapa" center={[-14.2, -51.9]} zoom={4}>
                    <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {focos.map((foco) => (
                        <CircleMarker
                            key={foco.id}
                            center={[foco.lat, foco.lon]}
                            radius={raioPorFrp(foco.frp)}
                            pathOptions={{ color: '#dc2626', fillOpacity: 0.7 }}
                        >
                            <Popup>
                                <strong>{foco.municipio}</strong> - {foco.estado}
                                <br />
                                Bioma: {foco.bioma}
                                <br />
                                Satélite: {foco.satelite}
                                <br />
                                Detectado em: {new Date(foco.dataHoraGmt).toLocaleString('pt-BR')}
                                <br />
                                Intensidade (FRP): {foco.frp ?? 'não informada'}
                            </Popup>
                        </CircleMarker>
                    ))}
                </MapContainer>

                <aside className="painel">
                    <Grafico titulo="Focos por estado (top 8)" dados={porEstado} cor="#dc2626" />
                    <Grafico titulo="Focos por bioma" dados={porBioma} cor="#ea580c" />
                </aside>
            </div>
        </div>
    )
}