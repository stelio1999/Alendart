import { Helmet } from "react-helmet-async";

export default function Privacy() {
  return (
    <div className="min-h-screen">
      <Helmet><title>Política de Privacidade — Alem Dart</title></Helmet>
      <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <h1 className="font-serif text-4xl font-bold mb-2">Política de Privacidade</h1>
        <p className="text-sm text-muted-foreground mb-10">Última actualização: 26 de Março de 2026</p>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
          <section>
            <h2 className="font-serif text-2xl font-semibold">1. Responsável pelo Tratamento</h2>
            <p>
              AAlem Dart ("nós", "nosso") é o responsável pelo tratamento dos
              teus dados pessoais. Se tiveres alguma questão sobre esta Política
              de Privacidade ou sobre as nossas práticas de tratamento de dados,
              contacta-nos através de:
            </p>
            <p>
              Email: <a href="mailto:privacy@vernis9.art" className="text-primary hover:underline">privacy@vernis9.art</a>
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">2. Dados Pessoais que Recolhemos</h2>
            <p>Recolhemos as seguintes categorias de dados pessoais:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Dados de conta:</strong> nome, endereço de email, palavra-passe (com hash), imagem de perfil</li>
              <li><strong>Dados de perfil de artista:</strong> biografia, país, especialização, ligações às redes sociais, imagens do portfólio</li>
              <li><strong>Dados de transacção:</strong> histórico de encomendas, conteúdo do carrinho, informações de envio</li>
              <li><strong>Dados de utilização:</strong> páginas visitadas, acções realizadas, tipo de navegador, endereço IP, informações do dispositivo</li>
              <li><strong>Dados de comunicação:</strong> mensagens, pedidos de apoio, feedback</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">3. Base Jurídica para o Tratamento</h2>
            <p>Tratamos os teus dados pessoais com base nas seguintes bases jurídicas ao abrigo do RGPD:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Execução de contrato (Art. 6.º, n.º 1, al. b)):</strong> para fornecer os serviços da plataforma, processar encomendas e gerir a tua conta</li>
              <li><strong>Interesses legítimos (Art. 6.º, n.º 1, al. f)):</strong> para melhorar os nossos serviços, prevenir fraudes e garantir a segurança da plataforma</li>
              <li><strong>Consentimento (Art. 6.º, n.º 1, al. a)):</strong> para comunicações de marketing opcionais e cookies não essenciais</li>
              <li><strong>Obrigação legal (Art. 6.º, n.º 1, al. c)):</strong> para cumprir leis e regulamentos aplicáveis</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">4. Como Utilizamos os Teus Dados</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Para criar e gerir a tua conta</li>
              <li>Para apresentar perfis de artistas e obras na galeria</li>
              <li>Para processar compras e facilitar a comunicação entre compradores e artistas</li>
              <li>Para operar leilões e funcionalidades de exposições</li>
              <li>Para enviar emails transaccionais (confirmações de encomenda, actualizações de conta)</li>
              <li>Para melhorar e personalizar a tua experiência na plataforma</li>
              <li>Para detectar e prevenir actividades fraudulentas ou não autorizadas</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">5. Cookies e Rastreamento</h2>
            <p>
              Utilizamos cookies essenciais para manter a tua sessão e
              preferências. Estes são estritamente necessários para o
              funcionamento da plataforma e não exigem consentimento ao abrigo
              da Directiva ePrivacy.
            </p>
            <p>
              Não utilizamos rastreadores publicitários de terceiros. Se no
              futuro introduzirmos análises ou cookies não essenciais,
              obteremos o teu consentimento prévio através de um banner de
              cookies claro.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">6. Partilha e Transferência de Dados</h2>
            <p>Não vendemos os teus dados pessoais. Podemos partilhar dados com:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Prestadores de infra-estrutura:</strong> serviços de alojamento e bases de dados localizados no EEE</li>
              <li><strong>Prestadores de serviços de email:</strong> para emails transaccionais (com acordos adequados de tratamento de dados)</li>
              <li><strong>Prestadores de autenticação:</strong> Google OAuth, quando escolhes iniciar sessão com o Google</li>
            </ul>
            <p>
              Quando os dados são transferidos para fora do EEE, garantimos que
              existem salvaguardas adequadas, tais como Cláusulas Contratuais
             -Tipo (CCT) ou decisões de adequação da Comissão Europeia.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">7. Conservação de Dados</h2>
            <p>
              Conservamos os teus dados pessoais apenas durante o tempo
              necessário para cumprir as finalidades descritas nesta política,
              ou conforme exigido por lei. Os dados de conta são conservados
              enquanto a tua conta estiver activa. Após a eliminação da conta,
              os dados pessoais são removidos no prazo de 30 dias, excepto
              quando a conservação for exigida por motivos legais ou
              regulamentares.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">8. Os Teus Direitos</h2>
            <p>
              Ao abrigo do RGPD, tens os seguintes direitos relativamente aos
              teus dados pessoais:
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Direito de acesso (Art. 15.º):</strong> obter uma cópia dos teus dados pessoais</li>
              <li><strong>Direito de rectificação (Art. 16.º):</strong> corrigir dados inexactos ou incompletos</li>
              <li><strong>Direito ao apagamento (Art. 17.º):</strong> solicitar a eliminação dos teus dados ("direito a ser esquecido")</li>
              <li><strong>Direito à limitação do tratamento (Art. 18.º):</strong> limitar a forma como utilizamos os teus dados</li>
              <li><strong>Direito à portabilidade dos dados (Art. 20.º):</strong> receber os teus dados num formato legível por máquina</li>
              <li><strong>Direito de oposição (Art. 21.º):</strong> opor-te ao tratamento baseado em interesses legítimos</li>
              <li><strong>Direito de retirar o consentimento:</strong> em qualquer momento, sem afectar o tratamento anterior</li>
            </ul>
            <p>
              Para exercer qualquer destes direitos, contacta-nos através de{" "}
              <a href="mailto:privacy@vernis9.art" className="text-primary hover:underline">privacy@vernis9.art</a>.
              Responderemos no prazo de 30 dias, conforme exigido pelo RGPD.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">9. Segurança dos Dados</h2>
            <p>
              Implementamos medidas técnicas e organizacionais adequadas para
              proteger os teus dados pessoais, incluindo encriptação em trânsito
              (TLS), palavras-passe com hash, controlos de acesso e avaliações
              de segurança regulares.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">10. Autoridade de Supervisão</h2>
            <p>
              Se acreditares que os teus direitos de protecção de dados foram
              violados, tens o direito de apresentar uma reclamação junto da
              autoridade de supervisão de protecção de dados local. Ao abrigo do
              RGPD, podes contactar a autoridade de supervisão do teu
              Estado-Membro da UE/EEE de residência. A lista completa das
              autoridades de protecção de dados da UE está disponível em{" "}
              <a href="https://edpb.europa.eu/about-edpb/about-edpb/members_en" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                edpb.europa.eu
              </a>.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">11. Alterações a Esta Política</h2>
            <p>
              Podemos actualizar esta Política de Privacidade periodicamente.
              As alterações materiais serão comunicadas por email ou através de
              um aviso destacado na plataforma. A tua utilização continuada da
             Alem Dart após as alterações constitui aceitação da política
              actualizada.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}