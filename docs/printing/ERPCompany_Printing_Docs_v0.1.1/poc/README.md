# Protótipos locais — não usar em produção

Cópias dos arquivos experimentais já usados em 15/12/2026, sem alterações. Não incluem nenhuma chave, certificado privado, senha, SQLite operacional ou biblioteca de terceiros. Executar somente com dados fictícios, usuário comum e loopback. Leia o código antes de executar. Não expor portas a outros dispositivos.

| Arquivo | Uso |
|---|---|
| FoodManager_T08_Assinador.cjs | Histórico, versão inicial com falha de conexão |
| FoodManager_T08_Assinador_v2.cjs | WSS corrigida, certificado demo |
| FoodManager_T08_DuasVias.cjs | Duas tarefas com certificado demo |
| FoodManager_T09_Fila.cjs | SQLite e transporte simulado, porta 8766 |
| FoodManager_0708_CertificadoProprio.cjs | CA própria, porta 8765, senha local oculta |
| FoodManager_SEG04_AssinaturaInvalida.cjs | Teste negativo de assinatura inválida, não usar para operação |

Os scripts demo podem deixar de funcionar após trocar a raiz do QZ; não reautorize certificados indiscriminadamente. Verifique o nome da impressora virtual e as portas. Para executar um script, abra PowerShell na pasta `poc`, use `node .\nome-do-arquivo.cjs`, e siga os guias. Para CA própria, acrescente a pasta PKI como argumento. Encerre com Ctrl+C antes de abrir outro servidor na mesma porta. O script T09 cria `FoodManager_T09_Fila.sqlite` ao executar normalmente; o reset remove dados fictícios apenas desse protótipo. O autoteste usa diretório temporário e não altera o banco histórico:

```powershell
node .\FoodManager_T09_Fila.cjs --self-test
```

Requer Node com `node:sqlite` (na reexecução 22.16.0, API experimental); QZ real não é usado no autoteste. Arquivos PRN/BIN em `../evidence`. Não envie binários diretamente à impressora de produção.

O assinador experimental aceita conteúdo arbitrário com token local válido, não atende requisitos de autorização de produção. Consulte CERTIFICATION_GUIDE. Não publique nem coloque em serviço.
