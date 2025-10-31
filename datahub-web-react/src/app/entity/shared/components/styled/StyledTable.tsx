import { Table } from 'antd';
import styled from 'styled-components/macro';

import { ANTD_GRAY } from '@app/entity/shared/constants';

export const StyledTable = styled(Table)`
    overflow: inherit;
    height: inherit;
    font-family: "Enterprise Sans VF" !important;
    &&& .ant-table-cell {
        font-weight: 400;
        font-size: 14px;
        color: rgba(0, 0, 0, 0.85);
        background-color: #fff;
    }
    &&& .ant-table-thead .ant-table-cell {
        font-weight: 500;
        font-size: 14px;
        color: #000000;
        background: #F5F5F5;
    }
    &&
        .ant-table-thead
        > tr
        > th:not(:last-child):not(.ant-table-selection-column):not(.ant-table-row-expand-icon-cell):not(
            [colspan]
        )::before {
        border: 1px solid ${ANTD_GRAY[4]};
    }
` as typeof Table;
// this above line preserves the Table component's generic-ness
