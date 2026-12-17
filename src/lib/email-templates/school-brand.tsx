import { Img, Section, Text } from '@react-email/components'
import logo from '@/assets/school-logo.png.asset.json'

export function SchoolEmailHeader() {
  return (
    <Section style={{ borderBottom: '3px solid #bd9144', padding: '0 0 22px', marginBottom: '28px' }}>
      <Img src={`https://hisgracesunyani.com${logo.url}`} width="80" height="80" alt="His Grace Academy school logo" style={{ margin: '0 auto 12px', objectFit: 'contain' }} />
      <Text style={{ color: '#173653', textAlign: 'center', fontSize: '22px', fontWeight: 'bold', margin: '0 0 4px' }}>His Grace Academy</Text>
      <Text style={{ color: '#5c6b7c', textAlign: 'center', fontSize: '13px', margin: '0' }}>Penkwase, Sunyani, Ghana · School portal</Text>
    </Section>
  )
}
