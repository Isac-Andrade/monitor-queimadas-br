import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

const API = 'http://localhost:8080/api'

export default function App() {
  const [focos, setFocos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    fetch(`${API}/focos`)
        .then((resposta) => {
          if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`)
          return resposta.json()
        })
        .then(setFocos)
        .catch((e) => setErro(e.message))
        .finally(() => setCarregando(false))
  }, [])

  return (
      <div className="app">
        <header className="topo">
          <h1>Monitor de Queimadas</h1>
          {carregando && <span>Carregando focos...</span>}
          {erro && <span>Não foi possível carregar: {erro}</span>}
          {!carregando && !erro && <span>{focos.length} focos no mapa</span>}
        </header>

        <MapContainer className="mapa" center={[-14.2, -51.9]} zoom={4}>
          <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {focos.map((foco) => (
              <CircleMarker
                  key={foco.id}
                  center={[foco.lat, foco.lon]}
                  radius={4}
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
      </div>
  )
}