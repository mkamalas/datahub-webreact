// import { debounce } from 'lodash';
// import * as QueryString from 'query-string';
import React, { useEffect, useState } from 'react';
// import { Helmet } from 'react-helmet-async';
// import { useHistory, useLocation } from 'react-router';
// import { useTheme } from 'styled-components';
//
// import analytics, { EventType } from '@app/analytics';
// import { useUserContext } from '@app/context/useUserContext';
// import { HALF_SECOND_IN_MS } from '@app/entity/shared/tabs/Dataset/Queries/utils/constants';
// import { SearchHeader } from '@app/search/SearchHeader';
// import { useSelectedSortOption } from '@app/search/context/SearchContext';
// import { getAutoCompleteInputFromQuickFilter } from '@app/search/utils/filterUtils';
// import { navigateToSearchUrl } from '@app/search/utils/navigateToSearchUrl';
// import useFilters from '@app/search/utils/useFilters';
// import { useBrowserTitle } from '@app/shared/BrowserTabTitleContext';
// import { useEntityRegistry } from '@app/useEntityRegistry';
// import { PageRoutes } from '@conf/Global';
// import { useQuickFiltersContext } from '@providers/QuickFiltersContext';
//
// import {
//     GetAutoCompleteMultipleResultsQuery,
//     useGetAutoCompleteMultipleResultsLazyQuery,
// } from '@graphql/search.generated';
// import { EntityType, FacetFilterInput } from '@types';
import { DataForgePageHeader } from '../dataforge/DataForgePageHeader';
import { FooterWithFeedback } from '../dataforge/components/FooterWithFeedback';

const styles = {
    children: {
        flex: '1',
        display: 'flex',
        flexDirection: 'column' as const,
    },
};

interface Props extends React.PropsWithChildren<any> {
    initialQuery?: string;
    viewsEnabled?: boolean;
}

/**
 * A page that includes a sticky header nav bar
 */
export const SearchablePage = ({ children, viewsEnabled }: Props) => {
    return (
        <>
            <DataForgePageHeader useSearch viewsEnabled={viewsEnabled} />
            <div style={styles.children}>{children}</div>
            <FooterWithFeedback />
        </>
    );
};
