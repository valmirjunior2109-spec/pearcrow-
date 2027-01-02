import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { STILLWORKS_URL } from "@/lib/founding";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Segurança",
  description: `Como a ${SITE_NAME} protege seu app, seu código e seus dados: o que o script do Cloud envia, o que nunca guarda e como avisar sobre uma falha.`,
  alternates: { canonical: "/pt/security", languages: { "en-US": "/security", "pt-BR": "/pt/security", "x-default": "/security" } },
};

/** A versão em português de src/app/security/page.tsx: as duas dizem o mesmo, e cada frase tem que bater com o código. */
export default function SecurityPagePt() {
  return (
    <LegalPage title="Segurança" updated="2 de janeiro de 2027" locale="pt">
      <p>
        A {SITE_NAME} roda dentro do seu app ou abre seu app num navegador de verdade. Isso só funciona se você puder confiar nela, então ela pede o mínimo possível. Esta página diz o que
        ela vê, o que não vê e o que fazer se você achar um problema.
      </p>

      <h2 id="cloud">Pearcrow Cloud: o script no seu app</h2>
      <ul>
        <li>
          <strong>O que ele envia:</strong> só falhas. De cada uma: o tipo do problema, o endereço sem parâmetros, o código de status, a mensagem e o código do erro, a página, onde no código da página aconteceu, o nome do último
          botão ou link clicado e quantas vezes aconteceu. Coloque data-pearcrow-ignore num elemento para deixar o nome dele de fora.
        </li>
        <li>
          <strong>O que ele nunca envia:</strong> o que seus visitantes digitam, os dados que seu app manda, cookies, gravações ou imagens da tela e respostas que deram certo. Quando um
          pedido falha, ele lê a resposta no navegador para achar a mensagem de erro.
        </li>
        <li>
          <strong>Limpeza em dobro:</strong> chaves, tokens, e-mails, ids e códigos longos que ele reconhece são removidos no navegador do visitante e de novo no nosso servidor. A limpeza
          funciona por padrões e pode deixar algo passar: não coloque dados pessoais em mensagens de erro.
        </li>
        <li>
          <strong>Seus visitantes:</strong> sem cookies e sem guardar nada no navegador deles. Não guardamos o IP nem o navegador: eles viram um código sem volta, diferente para cada
          problema e apagado depois de 30 dias.
        </li>
        <li>
          <strong>A chave que vai no script é pública.</strong> Ela só serve para enviar falhas. Não abre seu painel nem lê nada. Alguém poderia usá-la para mandar falhas falsas, por isso
          limitamos quantas aceitamos.
        </li>
        <li>
          <strong>Seu painel:</strong> abre com um link particular, sem senha. O navegador que você usa guarda a chave, então não crie nem abra um painel num computador compartilhado. Quando você confirma seu e-mail, o primeiro link para de funcionar e só o do e-mail abre o
          painel. Quem tiver o link consegue abrir, então guarde só para você. Se ele vazar, gere um
          novo no painel: os antigos de todos os seus projetos param de funcionar na hora, e os novos vão só para o seu e-mail.
        </li>
        <li>
          <strong>O banco de dados:</strong> só o nosso servidor lê as tabelas do Cloud. Elas não aceitam pedidos vindos de navegadores.
        </li>
        <li>
          <strong>Por quanto tempo guardamos:</strong> as falhas são apagadas 90 dias depois da última vez que apareceram no Pro, e 7 dias depois no plano grátis. Quando o Pro acaba, esperamos 30 dias antes de os 7 dias valerem.
        </li>
        <li>
          <strong>Atualizações:</strong> o script do Cloud vem de pearcrow.com e se atualiza sozinho, então as correções chegam sem trabalho para você. Isso quer dizer que você confia esse
          arquivo a nós, como em qualquer script hospedado. O código-fonte é <a href={STILLWORKS_URL}>aberto no GitHub</a>. O script grátis fica preso a uma versão, e o navegador o recusa se o
          arquivo mudar.
        </li>
      </ul>

      <h2>O que nunca pedimos</h2>
      <ul>
        <li>Conta ou e-mail para fazer um teste.</li>
        <li>Chave de API do seu app ou a sua própria senha. Se quiser testar a área com login, você pode passar uma conta de teste.</li>
        <li>SDK, script ou código de rastreamento no seu app para o teste por endereço. O script open source e o Pearcrow Cloud são separados e opcionais.</li>
        <li>Acesso ao seu código para o teste. Só se você pedir uma correção automática, e só nos repositórios que escolher.</li>
        <li>Dados de cartão nos nossos servidores: os pagamentos passam pelo Stripe.</li>
      </ul>

      <h2>O teste não muda nada no seu app</h2>
      <ul>
        <li>Ele abre suas páginas públicas como um visitante, no computador e no celular, e anota erros e pedidos que falharam.</li>
        <li>
          Depois, um agente de IA usa essas páginas: clica, abre menus e preenche campos com valores inventados. Depois de cada ação, qualquer pedido que enviaria ou mudaria dados é
          bloqueado antes de sair do navegador. Ele pula sair, apagar e cancelar.
        </li>
        <li>
          Se você passar uma conta de teste, o agente entra uma vez, só na página do seu próprio app e por HTTPS. O e-mail e a senha ficam na memória durante o teste: nunca são guardados,
          registrados em log, mandados para a IA ou mostrados no relatório. Os nomes das telas e dos botões de dentro aparecem no relatório.
        </li>
        <li>
          Para escolher o que testar, o endereço e o título da página e os textos dos botões, links e campos vão para o Claude, da Anthropic. Os prints e o que você digita no seu app não vão.
        </li>
        <li>Ele não testa endereços locais (localhost) nem redes privadas, então não serve para alcançar sistemas que não são públicos.</li>
        <li>Cada teste roda num navegador novo, descartado no fim.</li>
        <li>Os relatórios têm links longos e aleatórios. Você pode apagar um relatório e os prints dele no navegador que fez o teste.</li>
      </ul>

      <h2>O que a parte de segurança do teste faz</h2>
      <ul>
        <li>Lê o HTML e os scripts que seu app já manda para todo visitante e procura chaves secretas. Guardamos o tipo da chave e o arquivo, nunca a chave.</li>
        <li>Pede dois endereços conhecidos, /.env e /.git/HEAD, para ver se ficaram públicos. Lemos o começo da resposta e nunca a guardamos.</li>
        <li>Repete até três pedidos de leitura que sua página já fez, como se viessem de outro site, para ver se sua API confia em qualquer um.</li>
        <li>Olha os cabeçalhos de segurança e os cookies da página, e se os source maps são públicos.</li>
        <li>Nunca usa uma chave que encontra, nunca tenta senhas e nunca faz ataques. Ele acha erros comuns; não é uma auditoria de segurança completa.</li>
        <li>Teste só apps que são seus ou que você tem permissão para testar.</li>
      </ul>

      <h2>Correções automáticas no GitHub</h2>
      <ul>
        <li>Você instala o GitHub App da {SITE_NAME} só nos repositórios que escolher e pode removê-lo pelo GitHub quando quiser.</li>
        <li>Para cada correção pedimos ao GitHub um token de curta duração. Ele nunca é guardado e nunca chega ao código que escreve a correção: entra só na saída para o GitHub.</li>
        <li>A correção roda num ambiente isolado, que existe só para ela.</li>
        <li>As mudanças vão para uma branch separada e um pull request, nunca direto para a branch principal e nunca com force-push.</li>
        <li>
          A {SITE_NAME} só faz o merge quando as verificações do seu repositório passam. Sem verificações automáticas, com uma que falhou, com conflito ou com revisão obrigatória, o pull
          request fica aberto para você.
        </li>
        <li>Correções que mexem com segurança nunca recebem merge da {SITE_NAME}. Você revisa e faz o merge.</li>
        <li>O app pede ao GitHub: conteúdo e pull requests (leitura e escrita), verificações e status de commits (leitura) e metadados (leitura). Nada mais.</li>
      </ul>

      <h2>Seus dados</h2>
      <ul>
        <li>Guardamos um código sem volta, com sal, do seu endereço IP, nunca o endereço em si, só para limitar abuso.</li>
        <li>Sem cookies de propaganda ou rastreamento e sem rastreadores de anúncios.</li>
        <li>
          Não vendemos nem alugamos seus dados. A lista completa do que coletamos, e por quê, está na <Link href="/privacy">política de privacidade</Link> (em inglês).
        </li>
      </ul>

      <h2>O site</h2>
      <ul>
        <li>Só HTTPS, com HSTS, para o navegador nunca conectar sem criptografia.</li>
        <li>Uma Content Security Policy que só deixa o navegador carregar código da {SITE_NAME} e dos poucos serviços listados na política de privacidade.</li>
        <li>O site não pode ser embutido em outros sites (proteção contra clickjacking).</li>
        <li>Câmera, microfone, localização e outros recursos do navegador ficam desligados em todas as páginas.</li>
        <li>Os segredos ficam só no servidor, nunca no código que vai para o seu navegador.</li>
      </ul>

      <h2>O que não temos</h2>
      <p>
        A {SITE_NAME} é uma empresa pequena. Não temos certificado SOC 2 ou ISO 27001, auditoria externa nem programa pago de recompensa por falhas. Se sua empresa exige um deles, ainda não
        somos a escolha certa.
      </p>

      <h2>Se algo der errado</h2>
      <p>Se um incidente de segurança afetar seus dados, vamos te mandar um e-mail com o que aconteceu, quais dados foram envolvidos e o que fazer.</p>

      <h2 id="report">Avise sobre uma falha</h2>
      <p>
        Se você achar um problema de segurança, escreva para <a href={`mailto:${SUPPORT_EMAIL}?subject=Security`}>{SUPPORT_EMAIL}</a> com &quot;Security&quot; no assunto, os passos para
        repetir e o impacto. Respondemos em até 3 dias úteis, corrigimos com prioridade o que for confirmado e damos crédito a você, se quiser. Por favor, não acesse dados de outras pessoas,
        não faça testes de negação de serviço e não publique a falha antes da correção. Nosso contato também está em <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
      </p>
    </LegalPage>
  );
}
