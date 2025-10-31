import { generateData } from '../searchResult/dataGenerator';
import { DataProduct, SearchResult, SearchResults } from '../../../types.generated';
import { filterEntityByPath } from '../browsePathHelper';
import { dfSubscriptionEntity, DfSubscriptionEntityArg } from './dfSubscriptionEntity';
import { datasetSearchResult } from '../searchResult/datasetSearchResult';

type SearchResultArg = DfSubscriptionEntityArg;

const searchResult =
    (validDatasets: DataProduct[], { name, description, platform, dataProduct }: SearchResultArg) =>
    (): SearchResult => {
        const inputDataProduct = dataProduct;
        return {
            entity: dfSubscriptionEntity({
                name,
                description,
                platform,
                dataProduct: inputDataProduct,
            }),
            matchedFields: [],
            __typename: 'SearchResult',
        };
    };

type SubConfig = {
    name?: string;
    count?: number;
};

const subscriptionConfigs: SubConfig[] = [
    {
        // name: 'Foo Subscription',
        count: 15,
    },
];

const generateSearchResults = (): SearchResult[] => {
    const dfDatasets = filterEntityByPath({
        term: 'data-forge',
        searchResults: datasetSearchResult.searchResults,
    }) as DataProduct[];

    return subscriptionConfigs.flatMap(({ name, count = 1 }) => {
        return generateData<SearchResult>({
            generator: searchResult(dfDatasets, {
                name,
            }),
            count,
        });
    });
};

const searchResults = generateSearchResults();

export const dfSubscriptionSearchResult: SearchResults = {
    start: 0,
    count: 0,
    total: 0,
    searchResults,
    facets: [
        // {
        //     field: 'platform',
        //     aggregations: [
        //         {
        //             value: 's3',
        //             count: 22,
        //             __typename: 'AggregationMetadata',
        //         },
        //         {
        //             value: 'snowflake',
        //             count: 69,
        //             __typename: 'AggregationMetadata',
        //         },
        //         {
        //             value: 'bigquery',
        //             count: 104,
        //             __typename: 'AggregationMetadata',
        //         },
        //         {
        //             value: 'kafka',
        //             count: 7,
        //             __typename: 'AggregationMetadata',
        //         },
        //     ],
        //     __typename: 'FacetMetadata',
        // },
        // {
        //     field: 'origin',
        //     aggregations: [
        //         {
        //             value: 'prod',
        //             count: 202,
        //             __typename: 'AggregationMetadata',
        //         },
        //     ],
        //     __typename: 'FacetMetadata',
        // },
    ],
    __typename: 'SearchResults',
};
