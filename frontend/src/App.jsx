import { useEffect, useState } from 'react'
import {
    MapContainer, TileLayer, CircleMarker, Circle, Popup, useMap,
} from 'react-leaflet'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import 'leaflet/dist/leaflet.css'
import './App.css'

const API = 'http://localhost:8080/api'
const CENTRO_BRASIL = [-14.2, -51.9]

function raioPorFrp(frp) {
    if (frp == null) return 3
    return Math.min(4 + Math.sqrt(frp) * 0.6, 16)
}

function zoomPorRaio(raioKm) {
    if (raioKm <= 50) return 9
    if (raioKm <= 100) return 8
    if (raioKm <= 250) return 7
    return 6
}

async function buscar(caminho) {
    const resposta = await fetch(`${API}${caminho}`)
    if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`)
    return resposta.json()
}

function VoarPara({ perto }) {
    const mapa = useMap()
    useEffect(() => {
        if (perto) {
            mapa.flyTo([perto.lat, perto.lon], zoomPorRaio(perto.raioKm))
        } else {
            mapa.flyTo(CENTRO_BRASIL, 4)
        }
    }, [perto, mapa])
    return null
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

export default function App() {
    const [focos, setFocos] = useState([])
    const [porEstado, setPorEstado] = useState([])
    const [porBioma, setPorBioma] = useState([])
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState(null)

    const [raioKm, setRaioKm] = useState(100)
    const [perto, setPerto] = useState(null)
    const [buscandoPerto, setBuscandoPerto] = useState(false)
    const [erroPerto, setErroPerto] = useState(null)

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

    function buscarPerto(lat, lon) {
        setErroPerto(null)
        buscar(`/focos/proximos?lat=${lat}&lon=${lon}&raioKm=${raioKm}`)
            .then((lista) => setPerto({ lat, lon, raioKm, focos: lista }))
            .catch((e) => setErroPerto(e.message))
            .finally(() => setBuscandoPerto(false))
    }

    function focosPertoDeMim() {
        if (!navigator.geolocation) {
            setErroPerto('Seu navegador não suporta localização.')
            return
        }
        setBuscandoPerto(true)
        setErroPerto(null)
        navigator.geolocation.getCurrentPosition(
            (posicao) => buscarPerto(posicao.coords.latitude, posicao.coords.longitude),
            (e) => {
                const mensagens = {
                    1: 'Permissão de localização negada.',
                    2: 'Não foi possível obter a localização.',
                    3: 'Tempo esgotado ao obter a localização.',
                }
                setErroPerto(mensagens[e.code] ?? 'Erro ao obter a localização.')
                setBuscandoPerto(false)
            },
            { timeout: 10000 },
        )
    }

    function exemploCodo() {
        setBuscandoPerto(true)
        buscarPerto(-4.4, -43.85)
    }

    const focosNoMapa = perto ? perto.focos : focos

    return (
        <div className="app">
            <header className="topo">
                <h1>Monitor de Queimadas</h1>

                <div className="controles">
                    <label>
                        Raio:{' '}
                        <select value={raioKm} onChange={(e) => setRaioKm(Number(e.target.value))}>
                            <option value={50}>50 km</option>
                            <option value={100}>100 km</option>
                            <option value={250}>250 km</option>
                            <option value={500}>500 km</option>
                        </select>
                    </label>
                    <button onClick={focosPertoDeMim} disabled={buscandoPerto}>
                        {buscandoPerto ? 'Buscando...' : 'Focos perto de mim'}
                    </button>
                    <button onClick={exemploCodo} disabled={buscandoPerto}>
                        Exemplo: Codó (MA)
                    </button>
                    {perto && <button onClick={() => setPerto(null)}>Ver todos</button>}
                </div>

                {carregando && <span>Carregando...</span>}
                {erro && <span>Não foi possível carregar: {erro}</span>}
                {erroPerto && <span>{erroPerto}</span>}
                {!carregando && !erro && !erroPerto && (
                    <span>
            {perto
                ? `${perto.focos.length} focos em até ${perto.raioKm} km`
                : `${focos.length} focos no mapa`}
          </span>
                )}
            </header>

            <div className="conteudo">
                <MapContainer className="mapa" center={CENTRO_BRASIL} zoom={4}>
                    <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <VoarPara perto={perto} />

                    {perto && (
                        <>
                            <Circle
                                center={[perto.lat, perto.lon]}
                                radius={perto.raioKm * 1000}
                                pathOptions={{ color: '#2563eb', fillOpacity: 0.05 }}
                            />
                            <CircleMarker
                                center={[perto.lat, perto.lon]}
                                radius={6}
                                pathOptions={{ color: '#2563eb', fillOpacity: 1 }}
                            >
                                <Popup>Ponto de busca</Popup>
                            </CircleMarker>
                        </>
                    )}

                    {focosNoMapa.map((foco) => (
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
                                {foco.distanciaKm != null && (
                                    <>
                                        <br />
                                        Distância: {foco.distanciaKm.toFixed(1)} km
                                    </>
                                )}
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