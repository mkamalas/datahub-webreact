import { RocketOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import React, { useCallback } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components';

import analytics, { EventType } from '@app/analytics';
import { useUserContext } from '@app/context/useUserContext';
import { ANTD_GRAY_V2 } from '@app/entity/shared/constants';
import { ENTITY_SUB_TYPE_FILTER_NAME } from './utils/constants';

import { SuggestedText } from '@app/search/suggestions/SearchQuerySugggester';
import useGetSearchQueryInputs from '@app/search/useGetSearchQueryInputs';
import { navigateToSearchUrl } from '@app/search/utils/navigateToSearchUrl';
import NotFoundPreview from '../preview/NotFoundPreview';
import { NewStyledButton } from '../shared/styleUtils';

import { EntityType, FacetFilterInput, SearchSuggestion } from '@types';

const NoDataContainer = styled.div`
    font-size: 16px;
    color: ${ANTD_GRAY_V2[8]};
`;

const Section = styled.div`
    margin-bottom: 16px;
`;

const NoDataAssetSection = styled.div`
    font-family: 'Enterprise Sans VF';
    font-size: 24px;
    font-weight: 400;
    line-height: 32px;
    padding-bottom: 10px;
`;

const SuggestAssetSection = styled.div`
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    padding-bottom: 20px;
`;

const SuggestAssetText = styled.span`
    color: #000000;
`;

const SuggestAssetLink = styled.a`
    color: #0066f5;
    font-weight: 600;
`;

const ShowAllDataAssetsButton = styled(Button)`
    margin-bottom: 10px;
    width: 168px;
    height: 32px;
    padding: 4px 15px 4px 15px;
    border-radius: 20px;
    border: 1px solid #0066f5;
    background-color: #0066f5;
    color: #ffffff;
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-weight: 700;
    line-height: 22px;
    text-align: center;
`;

const ClearFiltersAndViewButton = styled(Button)`
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-weight: 700;
    line-height: 22px;
    text-align: center;
    border-radius: 20px;
    border: 1px solid #0066f5;
    color: #0066f5;
    width: 128px;
    height: 32px;
`;

function getRefineSearchText(filters: FacetFilterInput[], viewUrn?: string | null) {
    let text = '';
    if (filters.length && viewUrn) {
        text = 'clearing all filters and selected view';
    } else if (filters.length) {
        text = 'clearing all filters';
    } else if (viewUrn) {
        text = 'clearing the selected view';
    }

    return text;
}

interface Props {
    suggestions: SearchSuggestion[];
}

export default function EmptySearchResults({ suggestions }: Props) {
    const { query, filters, viewUrn } = useGetSearchQueryInputs();
    const history = useHistory();
    const userContext = useUserContext();
    const suggestText = suggestions.length > 0 ? suggestions[0].text : '';
    const refineSearchText = getRefineSearchText(filters, viewUrn);

    const onClickExploreAll = useCallback(() => {
        analytics.event({ type: EventType.SearchResultsExploreAllClickEvent });
        navigateToSearchUrl({ query: '*', history });
    }, [history]);

    const showAllDataAssets = useCallback(() => {
        navigateToSearchUrl({
            query: '*',
            filters: [
                {
                    field: ENTITY_SUB_TYPE_FILTER_NAME,
                    values: [EntityType.DataAsset],
                },
            ],
            history,
        });
    }, [history]);

    const searchForSuggestion = () => {
        navigateToSearchUrl({ query: suggestText, history });
    };

    const clearFiltersAndView = () => {
        navigateToSearchUrl({ query, history });
        userContext.updateLocalState({
            ...userContext.localState,
            selectedViewUrn: undefined,
        });
    };

    const isDataAssetFilter =
        filters?.filter(
            (facetFilter) =>
                facetFilter?.field === ENTITY_SUB_TYPE_FILTER_NAME &&
                facetFilter?.values?.includes(EntityType.DataAsset),
        )?.length > 0;

    const isDataProductFilter =
        filters?.filter(
            (facetFilter) =>
                facetFilter?.field === ENTITY_SUB_TYPE_FILTER_NAME &&
                facetFilter?.values?.includes(EntityType.DataProduct),
        )?.length > 0;

    const domainFilters = filters
        ?.filter((facetFilter) => facetFilter?.field === 'domains')
        ?.map((facetFilter) => facetFilter?.values);

    const showDataAssetEmptyResult = filters?.length < 4 && isDataAssetFilter && domainFilters?.length > 0;
    const showDataProductEmptyResult = filters?.length < 4 && isDataProductFilter && domainFilters?.length > 0;

    return (
        <NoDataContainer>
            {showDataAssetEmptyResult && <NotFoundPreview entityType={EntityType.DataAsset} />}
            {showDataProductEmptyResult && <NotFoundPreview entityType={EntityType.DataProduct} />}
            {(showDataAssetEmptyResult || showDataProductEmptyResult) && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '50px' }}>
                    <NewStyledButton isPrimary={false} baseColor="#0066F5" onClick={clearFiltersAndView}>
                        Clear all filters
                    </NewStyledButton>
                </div>
            )}
            {!showDataAssetEmptyResult && !showDataProductEmptyResult && refineSearchText && (
                <>
                    Try <SuggestedText onClick={clearFiltersAndView}>{refineSearchText}</SuggestedText>{' '}
                    {suggestText && (
                        <>
                            or searching for <SuggestedText onClick={searchForSuggestion}>{suggestText}</SuggestedText>
                        </>
                    )}
                </>
            )}
            {!showDataAssetEmptyResult && !showDataProductEmptyResult && !refineSearchText && suggestText && (
                <>
                    Did you mean <SuggestedText onClick={searchForSuggestion}>{suggestText}</SuggestedText>
                </>
            )}
            {!showDataAssetEmptyResult && !showDataProductEmptyResult && !refineSearchText && !suggestText && (
                <Button onClick={onClickExploreAll}>
                    <RocketOutlined /> Explore all
                </Button>
            )}
        </NoDataContainer>
    );
}
