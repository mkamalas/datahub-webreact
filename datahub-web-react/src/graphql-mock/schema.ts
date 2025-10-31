import { buildASTSchema } from 'graphql';
import gql from 'graphql-tag';
import { loader } from 'graphql.macro';

const appSchema = loader('../../../datahub-graphql-core/src/main/resources/app.graphql');
const entitySchema = loader('../../../datahub-graphql-core/src/main/resources/entity.graphql');
const searchSchema = loader('../../../datahub-graphql-core/src/main/resources/search.graphql');
const dataforgeSchema = loader('../../../datahub-graphql-core/src/main/resources/dataforge.graphql');

const graphQLSchemaAST = gql`
    ${appSchema}
    ${entitySchema}
    ${searchSchema}
    ${dataforgeSchema}
`;

export const graphQLSchema = buildASTSchema(graphQLSchemaAST);
