import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router';
import { Button, Col, Row, Tag, Typography } from 'antd';
import styled, { useTheme } from 'styled-components';

/* import moment from 'moment'; */
import { navigateToSearchUrl } from '../../search/utils/navigateToSearchUrl';
import analytics, { EventType } from '../../analytics';
import { SearchBar } from '../../search/SearchBar';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAllEntitySearchResults } from '../../../utils/customGraphQL/useGetAllEntitySearchResults';
import { useGetAutoCompleteMultipleResultsLazyQuery, GetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType } from '../../../types.generated';
import '../../../DataForge.less';
import { useGetEntityCountsQuery } from '../../../graphql/app.generated';
import { ANTD_GRAY } from '../../entity/shared/constants';

const styles = {
    navBar: { padding: '24px' },
    searchContainer: { width: '100%', marginTop: '40px' },
    logoImage: { width: 140 },
    searchBox: { width: '140vw', minWidth: 400, maxWidth: 1240, marginBottom: '12px' },
    subtitle: { marginTop: '28px', color: '#FFFFFF', fontSize: 12 },
};

function getSuggestionFieldsFromResult(result: GetSearchResultsQuery | undefined): string[] {
    return (
        (result?.search?.searchResults
            ?.map((searchResult) => searchResult.entity)
            ?.map((entity) => {
                switch (entity.__typename) {
                    case 'Dataset': {
                        // Datahub splits on period and takes the last element
                        // Due to the nature of our dataset names with kafka, this gives bad suggestions
                        // So we pick a random part, but never the last
                        if (entity.platform.name === 'kafka') {
                            const split = entity.name.split('.');
                            const random = Math.floor(Math.random() * (split.length - 1));
                            return split[random].length > 2 ? split[random] : null;
                        }
                        return entity.name.split('.').slice(-1)[0];
                    }
                    case 'CorpUser':
                        return entity.username;
                    case 'Chart':
                        return entity.properties?.name;
                    case 'Dashboard':
                        return entity.properties?.name;
                    case 'Tag':
                        return entity.name;
                    default:
                        return undefined;
                }
            })
            .filter(Boolean) as string[]) || []
    );
}

function truncate(input, length) {
    if (input.length > length) {
        return `${input.substring(0, length)}...`;
    }
    return input;
}

function sortRandom() {
    return 0.5 - Math.random();
}

const SearchBarContainer = styled.div`
    text-align: left;
`;

const SuggestionsContainer = styled.div`
    padding: 0px 30px;
    display: flex;
    flex-direction: column;
    justify-content: left;
    align-items: start;
`;

const SuggestionTagContainer = styled.div`
    display: flex;
    justify-content: left;
    align-items: center;
    flex-wrap: wrap;
    > div {
        margin-bottom: 12px;
    }
`;

const SuggestionButton = styled(Button)`
    padding: 0px;
    margin-bottom: 16px;
`;

const SuggestionTag = styled(Tag)`
    font-weight: 500;
    font-size: 12px;
    margin-bottom: 20px;
    && {
        padding: 8px 16px;
    }
`;

const SuggestedQueriesText = styled(Typography.Text)`
    margin-left: 12px;
    margin-bottom: 12px;
    color: ${ANTD_GRAY[8]};
`;

export const HomePageSearch = (): JSX.Element => {
    const history = useHistory();
    const entityRegistry = useEntityRegistry();
    const themeConfig = useTheme();
    const [getAutoCompleteResultsForMultiple, { data: suggestionsData }] = useGetAutoCompleteMultipleResultsLazyQuery();

    const [skipCount, setSkipCount] = useState(false);
    const [startAt, setStartAt] = useState(-1);
    const [suggestionsToShow, setSuggestionsToShow] = useState([] as string[]);
    const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);

    const { data, loading: loadingCount } = useGetEntityCountsQuery({
        variables: {
            input: {
                types: [EntityType.Dataset, EntityType.Tag],
            },
        },
        skip: skipCount, // Skip the call when the count has been fetched once
    });

    useEffect(() => {
        if (!loadingCount && !!data) {
            setSkipCount(true);
            const entityCount = data?.getEntityCounts?.counts
                ?.flatMap((elementCount) => elementCount.count)
                .reduce((a, b) => a + b, 0);
            const entities = Math.min(entityCount || 0, 10000);
            const random = Math.floor(Math.random() * (entities - 40));
            setStartAt(random > 0 ? random : 0);
        }
    }, [loadingCount, data]);

    // fetch some results from each entity to display search suggestions
    const allSearchResultsByType = useGetAllEntitySearchResults(
        {
            query: '*',
            start: startAt,
            count: 40,
            filters: [],
        },
        startAt === -1, // Skip the call until the count has been fetched
    );

    useEffect(() => {
        let result: string[] = [];
        const suggestionsLoading = Object.keys(allSearchResultsByType).some((type) => {
            return allSearchResultsByType[type].loading || !allSearchResultsByType[type].data;
        });
        if (!suggestionsLoading && !loadingCount && !suggestionsLoaded) {
            // TODO: Make this more dynamic.
            // Add a ticket.
            // Colored Tags: Feature Request...
            [EntityType.Dashboard, EntityType.Chart, EntityType.Dataset, EntityType.Tag].forEach((type) => {
                const suggestionsToShowForEntity = getSuggestionFieldsFromResult(allSearchResultsByType[type]?.data);
                const unique = Array.from(new Set(suggestionsToShowForEntity)).sort(sortRandom);
                const suggestionToAddToFront = unique?.pop();
                result = [...result, ...unique];
                if (suggestionToAddToFront) {
                    result.splice(0, 0, suggestionToAddToFront);
                }
            });
            setSuggestionsToShow(result);
            setSuggestionsLoaded(true);
        }
    }, [allSearchResultsByType]);
    const onSearch = (query: string, type?: EntityType) => {
        if (!query || query.trim().length === 0) {
            return;
        }
        analytics.event({
            type: EventType.SearchEvent,
            query,
            pageNumber: 1,
            originPath: window.location.pathname,
        });
        navigateToSearchUrl({
            type,
            query,
            history,
        });
    };

    const onAutoComplete = (query: string) => {
        if (query && query.trim() !== '') {
            getAutoCompleteResultsForMultiple({
                variables: {
                    input: {
                        query,
                        limit: 30,
                    },
                },
            });
        }
    };
    return (
        <>
            <Row style={{ padding: '0px 40px' }}>
                <Col span={24}>
                    <SearchBarContainer>
                        <SearchBar
                            placeholderText={themeConfig.content.search.searchbarMessage}
                            suggestions={suggestionsData?.autoCompleteForMultiple?.suggestions || []}
                            onSearch={onSearch}
                            onQueryChange={onAutoComplete}
                            autoCompleteStyle={styles.searchBox}
                            entityRegistry={entityRegistry}
                        />
                        {suggestionsToShow && suggestionsToShow.length > 0 && (
                            <SuggestionsContainer>
                                <SuggestedQueriesText strong>Try searching for</SuggestedQueriesText>
                                <SuggestionTagContainer>
                                    {suggestionsToShow.slice(0, 3).map((suggestion) => (
                                        <SuggestionButton
                                            key={suggestion}
                                            type="link"
                                            onClick={() =>
                                                navigateToSearchUrl({
                                                    type: undefined,
                                                    query: suggestion,
                                                    history,
                                                })
                                            }
                                        >
                                            <SuggestionTag>{truncate(suggestion, 40)}</SuggestionTag>
                                        </SuggestionButton>
                                    ))}
                                </SuggestionTagContainer>
                            </SuggestionsContainer>
                        )}
                    </SearchBarContainer>
                </Col>
            </Row>
        </>
    );
};
