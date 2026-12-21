# Fólio · Biblioteca pessoal

Leitor estático em português para GitHub Pages. Funciona com HTML, CSS, JavaScript, IndexedDB e PDF.js 5.6.205 incluído no projeto. Sem chave de API, instalação de pacotes ou compilação.

## Publicação

1. Crie o repositório folio no GitHub. Para usar o Pages no plano gratuito pessoal, escolha um repositório público.
2. Extraia o ZIP. Na página do repositório, use **Add file → Upload files** ou **uploading an existing file**. Envie o conteúdo extraído. Confirme que index.html está na raiz, ao lado de leitor.js, storage.js, style.css, paisagem.svg, pdf.min.mjs e pdf.worker.min.mjs. Confirme em **Commit changes**.
3. Em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**. Escolha **main** e **/(root)** e clique em **Save**.
4. Aguarde a publicação e abra **Visit site** na seção Pages. O endereço típico é https://SEU-USUARIO.github.io/folio/ . No celular, abra no Chrome atualizado e adicione à tela inicial.

[Guia oficial do GitHub Pages](https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Privacidade e cópias

A interface publicada pode ser pública. Os PDFs são lidos e armazenados no navegador, sem envio para o GitHub ou para a versão anterior. Nunca envie PDFs pessoais nem arquivos .folio ao repositório. O aplicativo não tem login próprio. Quem usar o mesmo perfil do navegador poderá acessar os livros. Evite hospedar código de terceiros na mesma origem.

Os dados dependem do perfil, do aparelho e do endereço usado. Limpar dados do site, usar sessão anônima ou ficar sem espaço pode causar perda de dados. Guarde os originais. Baixe uma cópia de cada livro após fazer marcações usando a seta para baixo na capa. O arquivo .folio inclui o PDF, a última página e os destaques e não é criptografado. Transfira-o para outro dispositivo e use **Importar cópia**. A restauração cria uma nova entrada. Não há sincronização automática. Evite editar o mesmo livro em várias abas.

## Leitura

- Use **Adicionar PDF** para escolher um ou vários livros salvos no dispositivo. Se o seletor do celular não abrir, tente o Chrome fora do navegador interno de outro aplicativo. PDFs protegidos por senha não são suportados.
- Toque em um trecho ou selecione palavras e escolha a cor. Em páginas escaneadas, ative **Área**, arraste sobre o trecho e desative a ferramenta para voltar a rolar. A marca por área registra a posição, sem reconhecimento de texto.
- Use as setas, o número da página e os botões de zoom. A aba **Destaques** permite retornar ao trecho. As anotações ficam separadas do PDF original.
- Para arquivos grandes, a memória e o espaço do aparelho podem limitar a importação. Se houver falha, tente um PDF pequeno e sem senha. Não limpe os dados do navegador antes de fazer as cópias.

## Teste local

Na pasta extraída, execute `python -m http.server 8000 --bind 127.0.0.1` ou use `py` no Windows. Abra http://127.0.0.1:8000/ . Abrir index.html por duplo clique pode bloquear os módulos.

Para validar o formato das cópias com Node.js 20 ou posterior, execute `node teste-backup.mjs`. Para testar a interface, importe um PDF de duas páginas, marque um trecho, avance, recarregue e confira o progresso e a aba Destaques.

PDF.js é distribuído sob Apache 2.0. Consulte pdfjs-license.txt.
